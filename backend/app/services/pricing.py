"""식자재 단가·메뉴 판매가 이력과 판매 스냅샷 계산.

단가, 판매가, 레시피는 valid_from 과 함께 이력으로 쌓인다. 판매를 저장할 때는 그날 유효한 값을
unit_price, unit_cost, fee 로 복사해 두기 때문에 이후 단가가 바뀌어도 지난 이익은 변하지 않는다.
"""

from collections import defaultdict
from collections.abc import Sequence
from datetime import date
from typing import NamedTuple, TypeVar

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..models import Channel, Ingredient, IngredientPriceHistory, Menu, MenuPriceHistory, RecipeItem, Sale, Store

PriceHistory = TypeVar("PriceHistory", IngredientPriceHistory, MenuPriceHistory)

# 처음 등록한 가격은 과거 판매에도 적용되도록 충분히 이른 날짜부터 유효한 것으로 둔다
HISTORY_START = date(2000, 1, 1)

# 원가율이 이 값 이상이면 점검 대상으로 본다
COST_RATE_WARNING = 0.4


class SaleSnapshot(NamedTuple):
    """판매 1개당 금액"""

    unit_price: int
    unit_cost: float
    fee: float


def _effective_at(history: Sequence[PriceHistory], on: date) -> PriceHistory | None:
    """on 날짜에 유효한 이력. 그 이전 이력이 없으면 첫 이력을 쓴다."""
    past = [entry for entry in history if entry.valid_from <= on]
    if past:
        return max(past, key=lambda entry: entry.valid_from)
    return history[0] if history else None


def recipe_to_json(items: Sequence[RecipeItem]) -> list[dict]:
    return [{"ingredient_id": item.ingredient_id, "qty": item.qty} for item in items]


class PriceBook:
    """가게의 단가·메뉴·채널을 한 번에 읽어 두고 날짜별 가격을 계산한다."""

    def __init__(self, db: Session, store: Store):
        ingredients = (
            select(Ingredient).where(Ingredient.store_id == store.id).options(selectinload(Ingredient.history))
        )
        menus = (
            select(Menu)
            .where(Menu.store_id == store.id)
            .options(selectinload(Menu.history), selectinload(Menu.recipe))
            .order_by(Menu.id)
        )
        channels = select(Channel).where(Channel.store_id == store.id)
        self.ingredients = {ingredient.id: ingredient for ingredient in db.scalars(ingredients)}
        self.menus = {menu.id: menu for menu in db.scalars(menus)}
        self.channels = {channel.id: channel for channel in db.scalars(channels)}

    @property
    def active_menus(self) -> list[Menu]:
        return [menu for menu in self.menus.values() if not menu.archived]

    def unit_price_at(self, ingredient_id: int, on: date) -> float:
        ingredient = self.ingredients.get(ingredient_id)
        if not ingredient:
            return 0.0
        price = _effective_at(ingredient.history, on) or ingredient
        return price.buy_price / price.buy_qty if price.buy_qty else 0.0

    def menu_version_at(self, menu_id: int, on: date) -> tuple[int, list[dict]]:
        """(판매가, 레시피)"""
        menu = self.menus[menu_id]
        version = _effective_at(menu.history, on)
        if version:
            return version.price, version.recipe
        return menu.price, recipe_to_json(menu.recipe)

    def menu_cost_at(self, menu_id: int, on: date) -> float:
        _, recipe = self.menu_version_at(menu_id, on)
        return sum(self.unit_price_at(item["ingredient_id"], on) * float(item["qty"]) for item in recipe)

    def current_menu_cost(self, menu: Menu) -> float:
        today = date.today()
        return sum(self.unit_price_at(item.ingredient_id, today) * item.qty for item in menu.recipe)

    def current_menu_costs(self) -> dict[int, float]:
        return {menu.id: self.current_menu_cost(menu) for menu in self.menus.values()}

    def snapshot(self, menu_id: int, channel_id: int, on: date) -> SaleSnapshot:
        price, _ = self.menu_version_at(menu_id, on)
        channel = self.channels.get(channel_id)
        fee = price * channel.fee_rate / 100 + channel.fixed_fee if channel else 0
        return SaleSnapshot(price, self.menu_cost_at(menu_id, on), fee)


def set_ingredient_price(
    ingredient: Ingredient,
    valid_from: date,
    price: int,
    qty: float,
    source: str = "manual",
    receipt_id: int | None = None,
) -> None:
    """valid_from 부터 적용되는 단가를 기록한다. 같은 날짜의 이력은 덮어쓴다."""
    entry = next((h for h in ingredient.history if h.valid_from == valid_from), None)
    if entry is None:
        entry = IngredientPriceHistory(valid_from=valid_from)
        ingredient.history.append(entry)
    entry.buy_price = price
    entry.buy_qty = qty
    entry.source = source
    entry.receipt_id = receipt_id

    current = _effective_at(sorted(ingredient.history, key=lambda h: h.valid_from), date.today())
    ingredient.buy_price = current.buy_price
    ingredient.buy_qty = current.buy_qty


def set_menu_version(menu: Menu, valid_from: date, price: int, recipe: list[dict]) -> None:
    """valid_from 부터 적용되는 판매가·레시피를 기록한다. 같은 날짜의 이력은 덮어쓴다."""
    entry = next((h for h in menu.history if h.valid_from == valid_from), None)
    if entry is None:
        entry = MenuPriceHistory(valid_from=valid_from)
        menu.history.append(entry)
    entry.price = price
    entry.recipe = recipe


def changed_menu_costs(db: Session, store: Store, before: dict[int, float]) -> list[dict]:
    """before 이후 원가가 달라진 메뉴 목록"""
    db.flush()
    prices = PriceBook(db, store)
    changed = []
    for menu in prices.menus.values():
        cost = prices.current_menu_cost(menu)
        if menu.id in before and round(cost) != round(before[menu.id]):
            changed.append(
                {
                    "id": menu.id,
                    "name": menu.name,
                    "cost_before": round(before[menu.id]),
                    "cost_after": round(cost),
                }
            )
    return changed


def refresh_menu_sales(db: Session, store: Store, menu_id: int, since: date) -> None:
    """since 이후 해당 메뉴 판매의 스냅샷을 현재 이력 기준으로 다시 계산한다."""
    db.flush()
    prices = PriceBook(db, store)
    sales = select(Sale).where(Sale.store_id == store.id, Sale.menu_id == menu_id, Sale.date >= since)
    for sale in db.scalars(sales):
        sale.unit_price, sale.unit_cost, sale.fee = prices.snapshot(menu_id, sale.channel_id, sale.date)


def refresh_sale_costs(db: Session, store: Store, since: date) -> dict | None:
    """since 이후 판매의 원가를 다시 계산하고, 바뀐 이익을 요약해 돌려준다. 바뀐 날이 없으면 None."""
    db.flush()
    prices = PriceBook(db, store)
    profit_delta: dict[date, float] = defaultdict(float)
    for sale in db.scalars(select(Sale).where(Sale.store_id == store.id, Sale.date >= since)):
        cost = prices.menu_cost_at(sale.menu_id, sale.date)
        delta = (sale.unit_cost - cost) * sale.qty
        if round(delta):
            profit_delta[sale.date] += delta
        sale.unit_cost = cost

    days = sorted(day for day, delta in profit_delta.items() if round(delta))
    if not days:
        return None
    return {
        "from": days[0].isoformat(),
        "to": days[-1].isoformat(),
        "days": len(days),
        "profit_delta": round(sum(profit_delta.values())),
    }

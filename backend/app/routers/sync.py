"""앱이 기기에 저장해 둘 가게 데이터를 한 번에 내려준다. 수정은 각 리소스의 API 로 한다."""

from collections import defaultdict

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..deps import CurrentStore, DbSession
from ..models import Channel, DailyAdjustment, FixedCost, Ingredient, Menu, OffDay, Receipt, Sale, Store
from ..serializers import serialize_channel, serialize_fixed_cost, serialize_receipt_detail, serialize_settings

router = APIRouter(tags=["동기화"])

RECEIPT_LIMIT = 100


@router.get("/state")
def get_store_state(store: CurrentStore, db: DbSession):
    menus = _load_menus(db, store)
    channels = db.scalars(select(Channel).where(Channel.store_id == store.id).order_by(Channel.id))
    ingredients = db.scalars(
        select(Ingredient)
        .where(Ingredient.store_id == store.id)
        .options(selectinload(Ingredient.history))
        .order_by(Ingredient.id)
    )
    adjustments = db.scalars(select(DailyAdjustment).where(DailyAdjustment.store_id == store.id))
    off_days = db.scalars(select(OffDay).where(OffDay.store_id == store.id))
    fixed_costs = db.scalars(select(FixedCost).where(FixedCost.store_id == store.id).order_by(FixedCost.paid_on))
    receipts = db.scalars(
        select(Receipt)
        .where(Receipt.store_id == store.id)
        .options(selectinload(Receipt.items))
        .order_by(Receipt.purchased_at.desc(), Receipt.id.desc())
        .limit(RECEIPT_LIMIT)
    )
    return {
        "store_id": store.id,
        "settings": serialize_settings(store),
        "channels": [serialize_channel(channel) for channel in channels],
        "ingredients": [_serialize_ingredient(ingredient) for ingredient in ingredients],
        "menus": [_serialize_menu(menu) for menu in menus],
        "sales": _sales_by_day(db, store, {menu.id for menu in menus}),
        "adjustments": [{"date": a.date.isoformat(), "discount": a.discount, "refund": a.refund} for a in adjustments],
        "off_days": [{"date": o.date.isoformat(), "status": o.status} for o in off_days],
        "fixed_costs": [serialize_fixed_cost(fixed_cost) for fixed_cost in fixed_costs],
        "receipts": [serialize_receipt_detail(receipt) for receipt in receipts],
    }


def _load_menus(db: Session, store: Store) -> list[Menu]:
    query = (
        select(Menu)
        .where(Menu.store_id == store.id, Menu.archived.is_(False))
        .options(selectinload(Menu.history), selectinload(Menu.recipe))
        .order_by(Menu.id)
    )
    return list(db.scalars(query))


def _sales_by_day(db: Session, store: Store, menu_ids: set[int]) -> dict[str, dict[int, dict[int, int]]]:
    """날짜 → 메뉴 id → 채널 id → 판매 개수"""
    sales = defaultdict(lambda: defaultdict(dict))
    for sale in db.scalars(select(Sale).where(Sale.store_id == store.id)):
        if sale.menu_id in menu_ids:
            sales[sale.date.isoformat()][sale.menu_id][sale.channel_id] = sale.qty
    return sales


def _serialize_ingredient(ingredient: Ingredient) -> dict:
    history = sorted(ingredient.history, key=lambda entry: entry.valid_from)
    return {
        "id": ingredient.id,
        "name": ingredient.name,
        "unit": ingredient.unit,
        "buy_price": ingredient.buy_price,
        "buy_qty": ingredient.buy_qty,
        "image_url": ingredient.image_url,
        "history": [
            {"from": entry.valid_from.isoformat(), "buy_price": entry.buy_price, "buy_qty": entry.buy_qty}
            for entry in history
        ],
    }


def _serialize_menu(menu: Menu) -> dict:
    history = sorted(menu.history, key=lambda entry: entry.valid_from)
    return {
        "id": menu.id,
        "name": menu.name,
        "price": menu.price,
        "image_url": menu.image_url,
        "recipe": [{"ingredient_id": item.ingredient_id, "qty": item.qty} for item in menu.recipe],
        "history": [
            {"from": entry.valid_from.isoformat(), "price": entry.price, "recipe": entry.recipe} for entry in history
        ],
    }

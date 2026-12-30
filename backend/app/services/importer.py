"""기기에 저장된 가게 데이터를 서버로 옮긴다. 기기의 문자열 key 는 서버 id 로 바꿔 연결한다."""

from sqlalchemy.orm import Session

from ..models import Channel, DailyAdjustment, FixedCost, Ingredient, Menu, OffDay, RecipeItem, Sale, Store
from ..schemas import (
    ImportChannel,
    ImportIngredient,
    ImportIngredientPrice,
    ImportMenu,
    ImportMenuVersion,
    ImportRecipeItem,
    ImportRequest,
    ImportSale,
)
from .pricing import HISTORY_START, PriceBook, set_ingredient_price, set_menu_version
from .templates import add_default_channels

IdMap = dict[str, int]


def import_store(db: Session, owner_id: str, payload: ImportRequest) -> dict:
    store = Store(
        owner_id=owner_id,
        name=payload.store.name,
        biz_type=payload.store.biz_type,
        biz_sub=payload.store.biz_sub,
        open_time=payload.store.open_time,
        close_time=payload.store.close_time,
        daily_goal=payload.daily_goal,
        tables=payload.tables,
        off_weekdays=payload.off_weekdays,
    )
    db.add(store)
    db.flush()

    channel_ids = _import_channels(db, store, payload.channels)
    ingredient_ids = _import_ingredients(db, store, payload.ingredients)
    menu_ids = _import_menus(db, store, payload.menus, ingredient_ids)
    sales_days = _import_sales(db, store, payload.sales, menu_ids, channel_ids)

    db.add_all(DailyAdjustment(store_id=store.id, **item.model_dump()) for item in payload.adjustments)
    db.add_all(OffDay(store_id=store.id, **item.model_dump()) for item in payload.off_days)
    db.add_all(FixedCost(store_id=store.id, **item.model_dump()) for item in payload.fixed_costs)
    db.commit()
    return {
        "store_id": store.id,
        "imported": {"menus": len(menu_ids), "ingredients": len(ingredient_ids), "sales_days": sales_days},
    }


def _import_channels(db: Session, store: Store, channels: list[ImportChannel]) -> IdMap:
    if not channels:
        add_default_channels(db, store)
        return {}
    ids: IdMap = {}
    for item in channels:
        channel = Channel(store_id=store.id, name=item.name, fee_rate=item.fee_rate, fixed_fee=item.fixed_fee)
        db.add(channel)
        db.flush()
        ids[item.key] = channel.id
    return ids


def _import_ingredients(db: Session, store: Store, ingredients: list[ImportIngredient]) -> IdMap:
    ids: IdMap = {}
    for item in ingredients:
        ingredient = Ingredient(store_id=store.id, name=item.name, unit=item.unit)
        history = item.history or [
            ImportIngredientPrice(valid_from=HISTORY_START, buy_price=item.buy_price, buy_qty=item.buy_qty)
        ]
        for entry in history:
            set_ingredient_price(ingredient, entry.valid_from, entry.buy_price, entry.buy_qty, "import")
        db.add(ingredient)
        db.flush()
        ids[item.key] = ingredient.id
    return ids


def _import_menus(db: Session, store: Store, menus: list[ImportMenu], ingredient_ids: IdMap) -> IdMap:
    def to_recipe(items: list[ImportRecipeItem]) -> list[dict]:
        return [
            {"ingredient_id": ingredient_ids[item.ingredient], "qty": item.qty}
            for item in items
            if item.ingredient in ingredient_ids
        ]

    ids: IdMap = {}
    for item in menus:
        menu = Menu(store_id=store.id, name=item.name, price=item.price)
        menu.recipe = [RecipeItem(**recipe_item) for recipe_item in to_recipe(item.recipe)]
        history = item.history or [ImportMenuVersion(valid_from=HISTORY_START, price=item.price, recipe=item.recipe)]
        for version in history:
            set_menu_version(menu, version.valid_from, version.price, to_recipe(version.recipe))
        db.add(menu)
        db.flush()
        ids[item.key] = menu.id
    return ids


def _import_sales(db: Session, store: Store, sales: list[ImportSale], menu_ids: IdMap, channel_ids: IdMap) -> int:
    """판매를 저장하고 판매가 있는 날 수를 돌려준다. 연결할 메뉴나 채널이 없는 판매는 건너뛴다."""
    prices = PriceBook(db, store)
    days = set()
    for item in sales:
        menu_id = menu_ids.get(item.menu)
        channel_id = channel_ids.get(item.channel)
        if menu_id is None or channel_id is None or item.qty <= 0:
            continue
        snapshot = prices.snapshot(menu_id, channel_id, item.date)
        db.add(
            Sale(
                store_id=store.id,
                date=item.date,
                menu_id=menu_id,
                channel_id=channel_id,
                qty=item.qty,
                **snapshot._asdict(),
            )
        )
        days.add(item.date)
    return len(days)

from datetime import date

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..deps import CurrentStore, DbSession
from ..errors import bad_request, not_found
from ..models import Channel, Ingredient, Menu, RecipeItem, Sale, Store
from ..schemas import MenuCreate, MenuUpdate, RecipeItemInput
from ..serializers import serialize_menu
from ..services.pricing import (
    COST_RATE_WARNING,
    HISTORY_START,
    PriceBook,
    recipe_to_json,
    refresh_menu_sales,
    set_menu_version,
)

router = APIRouter(tags=["메뉴·마진"])


def _get_menu(db: Session, store: Store, menu_id: int) -> Menu:
    menu = db.get(Menu, menu_id, options=[selectinload(Menu.recipe), selectinload(Menu.history)])
    if not menu or menu.store_id != store.id or menu.archived:
        raise not_found("메뉴")
    return menu


def _build_recipe(db: Session, store: Store, items: list[RecipeItemInput]) -> list[RecipeItem]:
    ingredient_ids = set(db.scalars(select(Ingredient.id).where(Ingredient.store_id == store.id)))
    if any(item.ingredient_id not in ingredient_ids for item in items):
        raise bad_request("레시피에 이 가게에 없는 식자재가 있어요.")
    return [RecipeItem(ingredient_id=item.ingredient_id, qty=item.qty) for item in items]


def _recipe_key(recipe: list[dict]) -> list[tuple[int, float]]:
    """재료 순서와 무관하게 레시피를 비교하기 위한 값"""
    return sorted((item["ingredient_id"], item["qty"]) for item in recipe)


@router.get("/menus")
def list_menus(store: CurrentStore, db: DbSession):
    prices = PriceBook(db, store)
    return {"items": [serialize_menu(menu, prices) for menu in prices.active_menus]}


@router.post("/menus", status_code=201)
def create_menu(payload: MenuCreate, store: CurrentStore, db: DbSession):
    menu = Menu(store_id=store.id, name=payload.name.strip(), price=payload.price, image_url=payload.image_url)
    menu.recipe = _build_recipe(db, store, payload.recipe)
    db.add(menu)
    set_menu_version(menu, HISTORY_START, menu.price, recipe_to_json(menu.recipe))
    db.commit()
    return serialize_menu(menu, PriceBook(db, store))


@router.put("/menus/{menu_id}")
def update_menu(menu_id: int, payload: MenuUpdate, store: CurrentStore, db: DbSession):
    """판매가·레시피를 바꾸면 valid_from(기본값 오늘)부터 적용된다. 과거 날짜면 그 이후 판매도 다시 계산한다."""
    menu = _get_menu(db, store, menu_id)
    changes = payload.model_dump(exclude_unset=True)
    if "name" in changes:
        menu.name = changes["name"].strip()
    if "image_url" in changes:
        menu.image_url = changes["image_url"]
    if "price" in changes or payload.recipe is not None:
        _update_menu_version(db, store, menu, payload)
    db.commit()
    return serialize_menu(menu, PriceBook(db, store))


def _update_menu_version(db: Session, store: Store, menu: Menu, payload: MenuUpdate) -> None:
    today = date.today()
    valid_from = payload.valid_from or today
    current_price, current_recipe = PriceBook(db, store).menu_version_at(menu.id, valid_from)

    price = payload.price if "price" in payload.model_fields_set else current_price
    recipe = current_recipe
    if payload.recipe is not None:
        recipe = recipe_to_json(_build_recipe(db, store, payload.recipe))
    if price == current_price and _recipe_key(recipe) == _recipe_key(current_recipe):
        return

    set_menu_version(menu, valid_from, price, list(recipe))
    db.flush()

    # 과거 날짜로 수정했다면 더 최근 이력이 있을 수 있으므로 오늘 유효한 값을 다시 읽는다
    menu.price, today_recipe = PriceBook(db, store).menu_version_at(menu.id, today)
    menu.recipe = [RecipeItem(ingredient_id=item["ingredient_id"], qty=float(item["qty"])) for item in today_recipe]
    if valid_from < today:
        refresh_menu_sales(db, store, menu.id, since=valid_from)


@router.delete("/menus/{menu_id}")
def delete_menu(menu_id: int, store: CurrentStore, db: DbSession):
    """판매 기록이 있는 메뉴는 지난 장부가 유지되도록 숨김 처리만 한다."""
    menu = _get_menu(db, store, menu_id)
    if db.scalar(select(Sale.id).where(Sale.menu_id == menu_id).limit(1)):
        menu.archived = True
    else:
        db.delete(menu)
    db.commit()
    return {"ok": True}


@router.get("/margin")
def list_margins(store: CurrentStore, db: DbSession):
    """메뉴별 원가율과 채널별 마진"""
    prices = PriceBook(db, store)
    channels = db.scalars(select(Channel).where(Channel.store_id == store.id).order_by(Channel.id)).all()
    items = [_menu_margin(menu, prices.current_menu_cost(menu), channels) for menu in prices.active_menus]
    return {"items": items, "warn_count": sum(item["warn"] for item in items)}


def _menu_margin(menu: Menu, cost: float, channels: list[Channel]) -> dict:
    cost_rate = cost / menu.price if menu.price else 0
    return {
        "menu_id": menu.id,
        "name": menu.name,
        "price": menu.price,
        "cost": round(cost),
        "cost_rate": round(cost_rate * 100, 1),
        "warn": cost_rate >= COST_RATE_WARNING,
        "margin_by_channel": [
            {
                "channel_id": channel.id,
                "name": channel.name,
                "margin": round(menu.price - cost - menu.price * channel.fee_rate / 100 - channel.fixed_fee),
            }
            for channel in channels
        ],
    }

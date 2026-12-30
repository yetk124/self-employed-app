from collections import Counter
from datetime import date

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..deps import CurrentStore, DbSession
from ..errors import ApiError, not_found
from ..models import Ingredient, Menu, RecipeItem, Store
from ..schemas import IngredientCreate, IngredientUpdate
from ..serializers import serialize_ingredient
from ..services.pricing import (
    HISTORY_START,
    PriceBook,
    changed_menu_costs,
    refresh_sale_costs,
    set_ingredient_price,
)

router = APIRouter(prefix="/ingredients", tags=["식자재"])


def _get_ingredient(db: Session, store: Store, ingredient_id: int) -> Ingredient:
    ingredient = db.get(Ingredient, ingredient_id, options=[selectinload(Ingredient.history)])
    if not ingredient or ingredient.store_id != store.id:
        raise not_found("식자재")
    return ingredient


@router.get("")
def list_ingredients(store: CurrentStore, db: DbSession):
    used_in = Counter(db.scalars(select(RecipeItem.ingredient_id).join(Menu).where(Menu.store_id == store.id)))
    ingredients = db.scalars(select(Ingredient).where(Ingredient.store_id == store.id).order_by(Ingredient.id))
    return {"items": [serialize_ingredient(i, used_in[i.id]) for i in ingredients]}


@router.post("", status_code=201)
def create_ingredient(payload: IngredientCreate, store: CurrentStore, db: DbSession):
    ingredient = Ingredient(store_id=store.id, **payload.model_dump())
    db.add(ingredient)
    set_ingredient_price(ingredient, HISTORY_START, payload.buy_price, payload.buy_qty)
    db.commit()
    return serialize_ingredient(ingredient)


@router.put("/{ingredient_id}")
def update_ingredient(ingredient_id: int, payload: IngredientUpdate, store: CurrentStore, db: DbSession):
    """단가를 바꾸면 valid_from(기본값 오늘)부터 적용된다. 과거 날짜면 그 이후 판매의 원가도 다시 계산한다."""
    ingredient = _get_ingredient(db, store, ingredient_id)
    costs_before = PriceBook(db, store).current_menu_costs()

    changes = payload.model_dump(exclude_unset=True)
    valid_from = changes.pop("valid_from", None) or date.today()
    price_changed = "buy_price" in changes or "buy_qty" in changes
    price = changes.pop("buy_price", ingredient.buy_price)
    qty = changes.pop("buy_qty", ingredient.buy_qty)
    for field, value in changes.items():
        setattr(ingredient, field, value)

    past_changed = None
    already_recorded = any(
        (h.valid_from, h.buy_price, h.buy_qty) == (valid_from, price, qty) for h in ingredient.history
    )
    if price_changed and not already_recorded:
        set_ingredient_price(ingredient, valid_from, price, qty)
        if valid_from < date.today():
            past_changed = refresh_sale_costs(db, store, valid_from)

    changed_menus = changed_menu_costs(db, store, costs_before)
    db.commit()
    return {**serialize_ingredient(ingredient), "changed_menus": changed_menus, "past_changed": past_changed}


@router.delete("/{ingredient_id}")
def delete_ingredient(ingredient_id: int, store: CurrentStore, db: DbSession):
    ingredient = _get_ingredient(db, store, ingredient_id)
    if db.scalar(select(RecipeItem.id).where(RecipeItem.ingredient_id == ingredient_id).limit(1)):
        raise ApiError(409, "IN_USE", "메뉴 레시피에서 먼저 빼 주세요.")
    db.delete(ingredient)
    db.commit()
    return {"ok": True}


@router.get("/{ingredient_id}/price-history")
def list_price_history(ingredient_id: int, store: CurrentStore, db: DbSession):
    ingredient = _get_ingredient(db, store, ingredient_id)
    return {
        "items": [
            {
                "valid_from": entry.valid_from.isoformat(),
                "buy_price": entry.buy_price,
                "buy_qty": entry.buy_qty,
                "unit_price": round(entry.buy_price / entry.buy_qty, 4),
                "source": entry.source,
                "receipt_id": entry.receipt_id,
            }
            for entry in ingredient.history
        ]
    }

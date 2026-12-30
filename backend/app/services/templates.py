"""업종 템플릿 (app/data/templates.json)."""

import json
from functools import lru_cache
from pathlib import Path

from sqlalchemy.orm import Session

from ..models import Channel, Ingredient, Menu, RecipeItem, Store
from .pricing import HISTORY_START, recipe_to_json, set_ingredient_price, set_menu_version

TEMPLATES_PATH = Path(__file__).resolve().parent.parent / "data" / "templates.json"


@lru_cache
def load_templates() -> dict:
    return json.loads(TEMPLATES_PATH.read_text(encoding="utf-8"))


def get_template(biz: str) -> dict | None:
    return load_templates()["templates"].get(biz)


def add_default_channels(db: Session, store: Store) -> None:
    for channel in load_templates()["channels"]:
        db.add(
            Channel(
                store_id=store.id,
                name=channel["name"],
                fee_rate=channel["fee_rate"],
                fixed_fee=channel["fixed_fee"],
            )
        )


def apply_template(db: Session, store: Store, biz: str) -> dict:
    """템플릿의 식자재와 메뉴를 가게에 추가하고 추가한 개수를 돌려준다."""
    template = get_template(biz)
    if not template:
        return {"menus": 0, "ingredients": 0}

    ingredient_ids: dict[str, int] = {}
    for row in template["ingredients"]:
        ingredient = Ingredient(store_id=store.id, name=row["name"], unit=row["unit"])
        set_ingredient_price(ingredient, HISTORY_START, row["buy_price"], row["buy_qty"], "import")
        db.add(ingredient)
        db.flush()
        ingredient_ids[row["key"]] = ingredient.id

    for row in template["menus"]:
        menu = Menu(store_id=store.id, name=row["name"], price=row["price"])
        menu.recipe = [
            RecipeItem(ingredient_id=ingredient_ids[item["ingredient"]], qty=item["qty"])
            for item in row["recipe"]
            if item["ingredient"] in ingredient_ids
        ]
        set_menu_version(menu, HISTORY_START, menu.price, recipe_to_json(menu.recipe))
        db.add(menu)
        db.flush()

    return {"menus": len(template["menus"]), "ingredients": len(template["ingredients"])}

"""ORM 모델 → API 응답 변환."""

from .models import Channel, FixedCost, Ingredient, Menu, Receipt, Store
from .services.pricing import PriceBook


def serialize_settings(store: Store) -> dict:
    return {
        "store_id": store.id,
        "name": store.name,
        "biz_type": store.biz_type,
        "biz_sub": store.biz_sub,
        "open_time": store.open_time,
        "close_time": store.close_time,
        "daily_goal": store.daily_goal,
        "tables": store.tables,
        "off_weekdays": store.off_weekdays or [],
        "notify": store.notify,
    }


def serialize_channel(channel: Channel) -> dict:
    return {
        "id": channel.id,
        "name": channel.name,
        "fee_rate": channel.fee_rate,
        "fixed_fee": channel.fixed_fee,
    }


def serialize_ingredient(ingredient: Ingredient, used_in: int = 0) -> dict:
    return {
        "id": ingredient.id,
        "name": ingredient.name,
        "unit": ingredient.unit,
        "buy_price": ingredient.buy_price,
        "buy_qty": ingredient.buy_qty,
        "unit_price": round(ingredient.buy_price / ingredient.buy_qty, 4) if ingredient.buy_qty else 0,
        "image_url": ingredient.image_url,
        "used_in": used_in,
    }


def serialize_menu(menu: Menu, prices: PriceBook) -> dict:
    cost = prices.current_menu_cost(menu)
    recipe = []
    for item in menu.recipe:
        ingredient = prices.ingredients.get(item.ingredient_id)
        recipe.append(
            {
                "ingredient_id": item.ingredient_id,
                "name": ingredient.name if ingredient else "?",
                "qty": item.qty,
                "unit": ingredient.unit if ingredient else "",
            }
        )
    return {
        "id": menu.id,
        "name": menu.name,
        "price": menu.price,
        "image_url": menu.image_url,
        "recipe": recipe,
        "cost": round(cost),
        "cost_rate": round(cost / menu.price * 100, 1) if menu.price else 0,
    }


def serialize_fixed_cost(fixed_cost: FixedCost) -> dict:
    return {
        "id": fixed_cost.id,
        "name": fixed_cost.name,
        "amount": fixed_cost.amount,
        "paid_on": fixed_cost.paid_on.isoformat(),
    }


def serialize_receipt(receipt: Receipt) -> dict:
    return {
        "id": receipt.id,
        "purchased_at": receipt.purchased_at.isoformat(),
        "vendor": receipt.vendor,
        "total": receipt.total,
        "count": sum(1 for item in receipt.items if item.action != "skip"),
        "fields_total": receipt.fields_total,
        "fields_edited": receipt.fields_edited,
        "ocr_source": receipt.ocr_source,
    }


def serialize_receipt_detail(receipt: Receipt) -> dict:
    return {
        **serialize_receipt(receipt),
        "image_path": receipt.image_path,
        "items": [
            {
                "name": item.name,
                "qty": item.qty,
                "unit": item.unit,
                "amount": item.amount,
                "action": item.action,
                "ingredient_id": item.ingredient_id,
            }
            for item in receipt.items
        ],
    }

"""영수증 분석과 저장."""

from dataclasses import asdict
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..errors import ApiError, bad_request
from ..models import Ingredient, Receipt, ReceiptItem, Store
from ..schemas import ReceiptConfirm, ReceiptItemInput
from . import matcher
from .pricing import HISTORY_START, PriceBook, changed_menu_costs, refresh_sale_costs, set_ingredient_price
from .receipt_ai import extract_receipt


def analyze_receipt(db: Session, store: Store, text: str, image_path: str | None) -> dict:
    parsed, structured_by = extract_receipt(text)
    candidates_by_item = matcher.match(db, store.id, [item.name for item in parsed.items])
    db.commit()  # 매칭 중 새로 계산한 식자재 임베딩을 저장한다

    today = date.today().isoformat()
    return {
        "image_path": image_path,
        "date": parsed.date if parsed.date and parsed.date <= today else today,
        "vendor": parsed.vendor,
        "total": parsed.total,
        "structured_by": structured_by,
        "items": [
            {
                **asdict(item),
                "candidates": [asdict(candidate) for candidate in candidates],
                "auto_match": matcher.auto_pick(candidates),
            }
            for item, candidates in zip(parsed.items, candidates_by_item, strict=True)
        ],
        "raw_text": text,
    }


def save_receipt(db: Session, store: Store, payload: ReceiptConfirm) -> dict:
    """영수증을 저장하고 품목별 action 에 따라 단가를 갱신(update)하거나 식자재를 추가(new)한다.

    구매일이 과거면 그 이후 판매의 원가도 다시 계산한다.
    """
    if payload.purchased_at > date.today():
        raise bad_request("구매일이 미래예요.")

    query = select(Ingredient).where(Ingredient.store_id == store.id).options(selectinload(Ingredient.history))
    ingredients = {ingredient.id: ingredient for ingredient in db.scalars(query)}
    costs_before = PriceBook(db, store).current_menu_costs()

    receipt = Receipt(
        store_id=store.id,
        purchased_at=payload.purchased_at,
        vendor=payload.vendor[:60],
        total=payload.total or sum(item.amount for item in payload.items if item.action != "skip"),
        image_path=payload.image_path,
        raw_text=payload.raw_text,
        ocr_source=payload.ocr_source,
        fields_total=payload.fields_total,
        fields_edited=payload.fields_edited,
    )
    db.add(receipt)
    db.flush()

    updated = added = 0
    for item in payload.items:
        ingredient = None
        if item.action != "skip" and (item.qty <= 0 or item.amount <= 0):
            raise bad_request(f"'{item.name}'의 양과 금액을 확인해 주세요.")
        if item.action == "update":
            ingredient = _find_ingredient(ingredients, item)
            set_ingredient_price(ingredient, payload.purchased_at, item.amount, item.qty, "receipt", receipt.id)
            matcher.learn_alias(db, store.id, item.name, ingredient.id)
            updated += 1
        elif item.action == "new":
            ingredient = _create_ingredient(db, store, item, receipt)
            added += 1
        receipt.items.append(
            ReceiptItem(
                name=item.name[:60],
                qty=item.qty,
                unit=item.unit[:4],
                amount=item.amount,
                action=item.action,
                ingredient_id=ingredient.id if ingredient else None,
            )
        )
    if not updated and not added:
        raise bad_request("반영할 품목이 없어요.")

    changed_menus = changed_menu_costs(db, store, costs_before)
    past_changed = None
    if updated and payload.purchased_at < date.today():
        past_changed = refresh_sale_costs(db, store, payload.purchased_at)
    db.commit()
    return {
        "receipt_id": receipt.id,
        "updated": updated,
        "added": added,
        "changed_menus": changed_menus,
        "past_changed": past_changed,
    }


def _find_ingredient(ingredients: dict[int, Ingredient], item: ReceiptItemInput) -> Ingredient:
    try:
        ingredient = ingredients.get(int(item.ingredient_id or 0))
    except ValueError:
        ingredient = None
    if not ingredient:
        raise bad_request(f"'{item.name}'을(를) 반영할 식자재를 찾을 수 없어요.")
    if ingredient.unit != item.unit:
        raise ApiError(409, "UNIT_MISMATCH", f"단위가 달라요. {ingredient.name}은(는) {ingredient.unit} 기준이에요.")
    return ingredient


def _create_ingredient(db: Session, store: Store, item: ReceiptItemInput, receipt: Receipt) -> Ingredient:
    ingredient = Ingredient(store_id=store.id, name=item.name.strip()[:40], unit=item.unit)
    set_ingredient_price(ingredient, HISTORY_START, item.amount, item.qty, "receipt", receipt.id)
    db.add(ingredient)
    db.flush()
    return ingredient

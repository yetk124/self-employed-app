from collections import Counter
from datetime import date

from fastapi import APIRouter, Query
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..deps import CurrentStore, DbSession
from ..errors import bad_request
from ..models import DailyAdjustment, OffDay, Sale, Store
from ..schemas import AdjustmentUpdate, DailySalesUpdate, OffDayUpdate
from ..services import stats
from ..services.pricing import PriceBook

router = APIRouter(tags=["판매·장부"])


def _get_adjustment(db: Session, store: Store, day: date) -> DailyAdjustment | None:
    query = select(DailyAdjustment).where(DailyAdjustment.store_id == store.id, DailyAdjustment.date == day)
    return db.scalars(query).first()


def _save_adjustment(db: Session, store: Store, day: date, discount: int, refund: int) -> None:
    adjustment = _get_adjustment(db, store, day)
    if not discount and not refund:
        if adjustment:
            db.delete(adjustment)
        return
    if not adjustment:
        adjustment = DailyAdjustment(store_id=store.id, date=day)
        db.add(adjustment)
    adjustment.discount = discount
    adjustment.refund = refund


def _serialize_day(db: Session, store: Store, day: date) -> dict:
    query = select(Sale).where(Sale.store_id == store.id, Sale.date == day).order_by(Sale.menu_id, Sale.channel_id)
    sales = db.scalars(query).all()
    adjustment = _get_adjustment(db, store, day)
    discount = adjustment.discount if adjustment else 0
    refund = adjustment.refund if adjustment else 0

    gross = sum(sale.unit_price * sale.qty for sale in sales)
    cost = sum(sale.unit_cost * sale.qty for sale in sales)
    fee = sum(sale.fee * sale.qty for sale in sales)
    revenue = gross - discount - refund
    return {
        "date": day.isoformat(),
        "items": [
            {
                "menu_id": sale.menu_id,
                "channel_id": sale.channel_id,
                "qty": sale.qty,
                "unit_price": sale.unit_price,
                "unit_cost": round(sale.unit_cost, 1),
                "fee": round(sale.fee, 1),
            }
            for sale in sales
        ],
        "discount": discount,
        "refund": refund,
        "totals": {
            "gross": round(gross),
            "revenue": round(revenue),
            "cost": round(cost),
            "fee": round(fee),
            "profit": round(revenue - cost - fee),
            "count": sum(sale.qty for sale in sales),
        },
    }


@router.get("/sales/{day}")
def get_daily_sales(day: date, store: CurrentStore, db: DbSession):
    return _serialize_day(db, store, day)


@router.put("/sales/{day}")
def replace_daily_sales(day: date, payload: DailySalesUpdate, store: CurrentStore, db: DbSession):
    """하루 판매를 통째로 교체한다. 그날 유효한 판매가·원가·수수료를 함께 저장한다."""
    if day > date.today():
        raise bad_request("미래 날짜에는 판매를 입력할 수 없어요.")
    prices = PriceBook(db, store)
    if any(item.menu_id not in prices.menus or item.channel_id not in prices.channels for item in payload.items):
        raise bad_request("이 가게에 없는 메뉴나 채널이 있어요.")

    quantities: Counter[tuple[int, int]] = Counter()
    for item in payload.items:
        quantities[item.menu_id, item.channel_id] += item.qty

    db.execute(delete(Sale).where(Sale.store_id == store.id, Sale.date == day))
    for (menu_id, channel_id), qty in quantities.items():
        if qty > 0:
            snapshot = prices.snapshot(menu_id, channel_id, day)
            db.add(
                Sale(
                    store_id=store.id,
                    date=day,
                    menu_id=menu_id,
                    channel_id=channel_id,
                    qty=qty,
                    **snapshot._asdict(),
                )
            )
    _save_adjustment(db, store, day, payload.discount, payload.refund)
    db.commit()
    return _serialize_day(db, store, day)


@router.delete("/sales")
def delete_all_sales(store: CurrentStore, db: DbSession):
    db.execute(delete(Sale).where(Sale.store_id == store.id))
    db.execute(delete(DailyAdjustment).where(DailyAdjustment.store_id == store.id))
    db.commit()
    return {"ok": True}


@router.put("/adjustments/{day}")
def update_adjustment(day: date, payload: AdjustmentUpdate, store: CurrentStore, db: DbSession):
    _save_adjustment(db, store, day, payload.discount, payload.refund)
    db.commit()
    return {"ok": True}


@router.put("/off-days/{day}")
def update_off_day(day: date, payload: OffDayUpdate, store: CurrentStore, db: DbSession):
    """status: off(임시 휴무), open(정기 휴무일이지만 영업), null(예외 해제)"""
    off_day = db.scalars(select(OffDay).where(OffDay.store_id == store.id, OffDay.date == day)).first()
    if payload.status is None:
        if off_day:
            db.delete(off_day)
    elif off_day:
        off_day.status = payload.status
    else:
        db.add(OffDay(store_id=store.id, date=day, status=payload.status))
    db.commit()
    return {"ok": True}


@router.get("/ledger")
def get_ledger(
    store: CurrentStore,
    db: DbSession,
    month: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}$"),
):
    """월별 달력, 거래 내역, 예상 매출, 요일별 평균"""
    return stats.ledger(db, store, month)

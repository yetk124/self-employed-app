from fastapi import APIRouter, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..deps import CurrentStore, DbSession
from ..errors import not_found
from ..models import FixedCost, Store
from ..schemas import FixedCostCreate, FixedCostUpdate
from ..serializers import serialize_fixed_cost

router = APIRouter(prefix="/fixed-costs", tags=["고정비"])


def _get_fixed_cost(db: Session, store: Store, fixed_cost_id: int) -> FixedCost:
    fixed_cost = db.get(FixedCost, fixed_cost_id)
    if not fixed_cost or fixed_cost.store_id != store.id:
        raise not_found("고정비")
    return fixed_cost


@router.get("")
def list_fixed_costs(
    store: CurrentStore,
    db: DbSession,
    month: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}$"),
):
    """고정비 목록과 합계. month 가 없으면 전체 기간을 조회한다."""
    query = select(FixedCost).where(FixedCost.store_id == store.id).order_by(FixedCost.paid_on.desc())
    fixed_costs = [f for f in db.scalars(query) if not month or f.paid_on.strftime("%Y-%m") == month]
    total = sum(f.amount for f in fixed_costs)
    return {
        "month": month,
        "total": total,
        "per_table": round(total / store.tables) if month and store.tables else None,
        "items": [serialize_fixed_cost(f) for f in fixed_costs],
    }


@router.post("", status_code=201)
def create_fixed_cost(payload: FixedCostCreate, store: CurrentStore, db: DbSession):
    fixed_cost = FixedCost(
        store_id=store.id,
        name=payload.name.strip(),
        amount=payload.amount,
        paid_on=payload.paid_on,
    )
    db.add(fixed_cost)
    db.commit()
    return serialize_fixed_cost(fixed_cost)


@router.put("/{fixed_cost_id}")
def update_fixed_cost(fixed_cost_id: int, payload: FixedCostUpdate, store: CurrentStore, db: DbSession):
    fixed_cost = _get_fixed_cost(db, store, fixed_cost_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(fixed_cost, field, value)
    db.commit()
    return {"ok": True, **serialize_fixed_cost(fixed_cost)}


@router.delete("/{fixed_cost_id}")
def delete_fixed_cost(fixed_cost_id: int, store: CurrentStore, db: DbSession):
    db.delete(_get_fixed_cost(db, store, fixed_cost_id))
    db.commit()
    return {"ok": True}

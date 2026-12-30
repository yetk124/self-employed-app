from datetime import date
from typing import Literal

from fastapi import APIRouter, Query

from ..deps import CurrentStore, DbSession
from ..services import stats
from ..services.summary import get_summary

router = APIRouter(tags=["홈·지표"])


@router.get("/dashboard")
def get_dashboard(
    store: CurrentStore,
    db: DbSession,
    month: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}$"),
):
    """월 매출·지출·이익, 손익분기점, 최근 7일 매출, 최근 거래"""
    return stats.dashboard(db, store, month)


@router.get("/metrics")
def get_metrics(
    store: CurrentStore,
    db: DbSession,
    period: Literal["d", "w", "m"] = "w",
    slot: str | None = Query(default=None, description="lunch | dinner | 15-17"),
):
    return stats.metrics(db, store, period, slot)


@router.get("/summary")
def get_daily_summary(
    store: CurrentStore,
    db: DbSession,
    day: date | None = Query(default=None, alias="date"),
    refresh: bool = False,
):
    """주간 요약 문장. 하루에 한 번 생성해 저장하고, refresh=true 면 다시 만든다."""
    summary = get_summary(db, store, day or date.today(), refresh)
    return {
        "date": summary.date.isoformat(),
        "text": summary.text,
        "facts": summary.facts,
        "source": summary.source,
        "cached": not refresh and summary.created_at is not None,
    }

"""주간 요약 문장. 수치는 서버에서 계산하고 LLM 은 문장만 만든다."""

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import DailySummary, Store
from .llm import chat
from .pricing import COST_RATE_WARNING, PriceBook
from .stats import weekly_facts

SYSTEM_PROMPT = """너는 식당 사장님에게 이번 주 장사를 2~3문장으로 알려 주는 도우미야.
받은 숫자만 써. 숫자를 바꾸거나 새로 만들지 마. 반말 말고 '~해요' 체로, 제안은 1개만."""


def get_summary(db: Session, store: Store, day: date, refresh: bool = False) -> DailySummary:
    query = select(DailySummary).where(DailySummary.store_id == store.id, DailySummary.date == day)
    summary = db.scalars(query).first()
    if summary and not refresh:
        return summary

    facts = {**weekly_facts(db, store, day), "warn_menus": _high_cost_menus(db, store)}
    generated = chat(SYSTEM_PROMPT, f"이번 주 숫자: {facts}", max_tokens=200)

    if not summary:
        summary = DailySummary(store_id=store.id, date=day)
        db.add(summary)
    summary.text = (generated or _fallback_text(facts)).strip()
    summary.facts = facts
    summary.source = "llm" if generated else "rule"
    summary.model = get_settings().llm_model if generated else None
    db.commit()
    return summary


def _high_cost_menus(db: Session, store: Store) -> list[str]:
    prices = PriceBook(db, store)
    return [
        menu.name
        for menu in prices.active_menus
        if menu.price and prices.current_menu_cost(menu) / menu.price >= COST_RATE_WARNING
    ]


def _fallback_text(facts: dict) -> str:
    """LLM 을 쓸 수 없을 때의 요약"""
    sentences = []
    change = facts["week_change_pct"]
    if change is not None:
        direction = "늘었어요" if change >= 0 else "줄었어요"
        sentences.append(f"이번 주 매출은 지난주 같은 기간보다 {abs(change)}% {direction}.")
    if facts["best_menu"]:
        sentences.append(f"가장 많이 남긴 메뉴는 {facts['best_menu']}예요.")
    if facts["warn_menus"]:
        menus = ", ".join(facts["warn_menus"])
        sentences.append(f"{menus} 원가율이 40%를 넘어요. 가격이나 양을 점검해 보세요.")
    elif not facts["today_entered"]:
        sentences.append("영업이 끝나면 오늘 판매를 입력해 주세요.")
    return " ".join(sentences) or "판매를 입력하면 이번 주 흐름을 알려 드려요."

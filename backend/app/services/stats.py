"""홈·장부·지표 집계. 앱의 lib/calc.ts 와 계산 규칙이 같아야 한다.

- 매출 = 총매출 − 할인 − 환불
- 지출 = 식자재 원가 + 채널 수수료·포장비 + 고정비(낸 날 전액)
"""

import calendar
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Channel, DailyAdjustment, FixedCost, Menu, OffDay, Receipt, Sale, Store

ONE_DAY = timedelta(days=1)
ONE_WEEK = timedelta(days=7)

# 시간대별 판매 기록이 없어 일반적인 식당의 방문 분포로 시간대 비중을 추정한다
HOURLY_WEIGHT = {11: 8, 12: 16, 13: 12, 14: 5, 15: 3, 16: 3, 17: 7, 18: 13, 19: 14, 20: 10, 21: 5, 22: 3}
TIME_SLOTS = {"lunch": (11, 14), "dinner": (17, 21)}

DEFAULT_TABLES = 12
MENUS_PER_TABLE_VISIT = 2  # 회전율 추정용: 홀 메뉴 2개를 테이블 이용 1회로 본다


def days_in_month(year: int, month: int) -> int:
    return calendar.monthrange(year, month)[1]


def month_range(year: int, month: int) -> tuple[date, date]:
    return date(year, month, 1), date(year, month, days_in_month(year, month))


def previous_month(year: int, month: int) -> tuple[int, int]:
    return (year, month - 1) if month > 1 else (year - 1, 12)


def date_range(start: date, end: date) -> list[date]:
    return [start + timedelta(days=n) for n in range((end - start).days + 1)]


def weekday_from_sunday(day: date) -> int:
    """앱과 같은 요일 번호 (0=일요일)"""
    return day.isoweekday() % 7


def _parse_month(month: str | None) -> tuple[int, int]:
    if month:
        year, month_number = month.split("-")
        return int(year), int(month_number)
    today = date.today()
    return today.year, today.month


@dataclass
class DayStats:
    gross: float = 0
    discount: int = 0
    refund: int = 0
    cost: float = 0
    fee: float = 0
    count: int = 0
    hall_count: int = 0
    menu_counts: Counter[int] = field(default_factory=Counter)
    menu_profits: dict[int, float] = field(default_factory=lambda: defaultdict(float))

    @property
    def revenue(self) -> float:
        return self.gross - self.discount - self.refund

    def add_sale(self, sale: Sale, is_hall: bool) -> None:
        self.gross += sale.unit_price * sale.qty
        self.cost += sale.unit_cost * sale.qty
        self.fee += sale.fee * sale.qty
        self.count += sale.qty
        if is_hall:
            self.hall_count += sale.qty
        self.menu_counts[sale.menu_id] += sale.qty
        self.menu_profits[sale.menu_id] += (sale.unit_price - sale.unit_cost - sale.fee) * sale.qty


@dataclass
class PeriodStats:
    gross: float = 0
    discount: int = 0
    refund: int = 0
    cost: float = 0
    fee: float = 0
    fixed_cost: float = 0
    fixed_cost_estimated: bool = False
    count: int = 0
    hall_count: int = 0
    open_days: int = 0
    menu_counts: Counter[int] = field(default_factory=Counter)

    @property
    def revenue(self) -> float:
        return self.gross - self.discount - self.refund

    @property
    def gross_profit(self) -> float:
        return self.revenue - self.cost

    @property
    def net_profit(self) -> float:
        return self.gross_profit - self.fee - self.fixed_cost

    @property
    def contribution_rate(self) -> float:
        """공헌이익률 = (매출 − 변동비) ÷ 매출"""
        return (self.revenue - self.cost - self.fee) / self.revenue if self.revenue > 0 else 0

    @property
    def cost_rate(self) -> float | None:
        return round(self.cost / self.revenue * 100, 1) if self.revenue > 0 else None

    @property
    def average_order_value(self) -> int:
        return round(self.revenue / self.count) if self.count else 0

    def add_day(self, day: DayStats) -> None:
        self.gross += day.gross
        self.discount += day.discount
        self.refund += day.refund
        self.cost += day.cost
        self.fee += day.fee
        self.count += day.count
        self.hall_count += day.hall_count
        self.menu_counts += day.menu_counts


class StoreData:
    """집계에 필요한 기간의 판매·할인·휴무·고정비를 한 번에 읽어 둔다."""

    def __init__(self, db: Session, store: Store, start: date, end: date):
        self.store = store
        self.days = self._load_days(db, store, start, end)
        self.off_days = {
            off_day.date: off_day.status for off_day in db.scalars(select(OffDay).where(OffDay.store_id == store.id))
        }
        self.fixed_costs = db.scalars(select(FixedCost).where(FixedCost.store_id == store.id)).all()
        self.menu_names = dict(db.execute(select(Menu.id, Menu.name).where(Menu.store_id == store.id)).all())

    @staticmethod
    def _load_days(db: Session, store: Store, start: date, end: date) -> dict[date, DayStats]:
        channels = db.scalars(select(Channel).where(Channel.store_id == store.id).order_by(Channel.id)).all()
        hall = next((channel for channel in channels if channel.name == "홀"), channels[0] if channels else None)
        hall_id = hall.id if hall else None

        days: dict[date, DayStats] = defaultdict(DayStats)
        sales = select(Sale).where(Sale.store_id == store.id, Sale.date.between(start, end))
        for sale in db.scalars(sales):
            days[sale.date].add_sale(sale, is_hall=sale.channel_id == hall_id)
        adjustments = select(DailyAdjustment).where(
            DailyAdjustment.store_id == store.id, DailyAdjustment.date.between(start, end)
        )
        for adjustment in db.scalars(adjustments):
            days[adjustment.date].discount += adjustment.discount
            days[adjustment.date].refund += adjustment.refund
        return days

    def day(self, day: date) -> DayStats:
        return self.days.get(day) or DayStats()

    def is_off(self, day: date) -> bool:
        status = self.off_days.get(day)
        if status:
            return status == "off"
        return weekday_from_sunday(day) in (self.store.off_weekdays or [])

    def is_open(self, day: date) -> bool:
        """휴무일이라도 판매가 있으면 영업한 날로 본다."""
        return self.day(day).count > 0 or not self.is_off(day)

    def fixed_costs_between(self, start: date, end: date) -> int:
        return sum(f.amount for f in self.fixed_costs if start <= f.paid_on <= end)

    def monthly_fixed_cost(self, year: int, month: int) -> tuple[int, bool]:
        """(금액, 추정 여부). 아직 입력하지 않은 달은 지난달 금액으로 추정한다."""
        amount = self.fixed_costs_between(*month_range(year, month))
        if amount:
            return amount, False
        previous = self.fixed_costs_between(*month_range(*previous_month(year, month)))
        return previous, previous > 0

    def summarize_month(self, year: int, month: int, last_day: int | None = None) -> dict:
        first, last = month_range(year, month)
        if last_day:
            last = min(last, first + timedelta(days=last_day - 1))
        days = [self.day(day) for day in date_range(first, min(last, date.today()))]
        revenue = sum(day.revenue for day in days)
        fixed = self.fixed_costs_between(first, last)
        spend = sum(day.cost for day in days) + sum(day.fee for day in days) + fixed
        return {
            "revenue": round(revenue),
            "spend": round(spend),
            "profit": round(revenue - spend),
            "fixed": fixed,
        }

    def summarize_days(self, days: list[date], fixed_cost_on_paid_date: bool = False) -> PeriodStats:
        """기간 합계. 고정비는 하루치로 나눠 더하고, fixed_cost_on_paid_date 면 낸 날 전액으로 더한다."""
        stats = PeriodStats()
        today = date.today()
        for day in days:
            if day > today:
                continue
            stats.add_day(self.day(day))
            stats.open_days += self.is_open(day)
            fixed_cost, estimated = self.monthly_fixed_cost(day.year, day.month)
            stats.fixed_cost += fixed_cost / days_in_month(day.year, day.month)
            stats.fixed_cost_estimated |= estimated
        if fixed_cost_on_paid_date and days:
            stats.fixed_cost = self.fixed_costs_between(days[0], min(days[-1], today))
            stats.fixed_cost_estimated = False
        return stats


def _break_even(data: StoreData) -> dict:
    """손익분기점 = 한 달 고정비 ÷ 최근 30일 공헌이익률"""
    today = date.today()
    recent = data.summarize_days(date_range(today - timedelta(days=29), today))
    achieved = data.summarize_days(date_range(today.replace(day=1), today)).revenue
    fixed_cost, estimated = data.monthly_fixed_cost(today.year, today.month)
    contribution_rate = recent.contribution_rate

    target = fixed_cost / contribution_rate if contribution_rate > 0 and fixed_cost > 0 else None
    return {
        "target": round(target) if target else None,
        "achieved": round(achieved),
        "rate": round(achieved / target * 100) if target else None,
        "per_day": round(target / days_in_month(today.year, today.month)) if target else None,
        "fixed": fixed_cost,
        "fixed_estimated": estimated,
        "contribution_rate": round(contribution_rate * 100, 1),
    }


def _transactions(db: Session, data: StoreData, start: date, end: date) -> list[dict]:
    transactions = [
        {"type": "sales", "date": day.isoformat(), "amount": round(stats.revenue), "count": stats.count}
        for day, stats in data.days.items()
        if start <= day <= end and stats.count
    ]
    receipts = select(Receipt).where(Receipt.store_id == data.store.id, Receipt.purchased_at.between(start, end))
    transactions += [
        {
            "type": "receipt",
            "id": receipt.id,
            "date": receipt.purchased_at.isoformat(),
            "vendor": receipt.vendor,
            "amount": -receipt.total,
        }
        for receipt in db.scalars(receipts)
    ]
    transactions += [
        {
            "type": "fixed",
            "id": fixed_cost.id,
            "date": fixed_cost.paid_on.isoformat(),
            "name": fixed_cost.name,
            "amount": -fixed_cost.amount,
        }
        for fixed_cost in data.fixed_costs
        if start <= fixed_cost.paid_on <= end
    ]
    return sorted(transactions, key=lambda t: t["date"], reverse=True)


def dashboard(db: Session, store: Store, month: str | None) -> dict:
    today = date.today()
    year, month_number = _parse_month(month)
    first, last = month_range(year, month_number)
    previous = previous_month(year, month_number)
    is_current = first == today.replace(day=1)

    data = StoreData(db, store, date(*previous, 1) - 2 * ONE_WEEK, last)
    # 진행 중인 달은 지난달의 같은 날짜까지와 비교한다
    last_day = today.day if is_current else None
    week_end = today if is_current else last
    return {
        "month": {
            **data.summarize_month(year, month_number, last_day),
            "prev": data.summarize_month(*previous, last_day),
        },
        "bep": _break_even(data) if is_current else None,
        "week": [_week_day(data, day) for day in date_range(week_end - 6 * ONE_DAY, week_end)],
        "recent": _transactions(db, data, first, last)[:5],
    }


def _week_day(data: StoreData, day: date) -> dict:
    current, previous = data.day(day), data.day(day - ONE_WEEK)
    return {
        "date": day.isoformat(),
        "revenue": round(current.revenue) if current.count else None,
        "prev_revenue": round(previous.revenue) if previous.count else None,
        "off": not data.is_open(day),
    }


def ledger(db: Session, store: Store, month: str | None) -> dict:
    today = date.today()
    year, month_number = _parse_month(month)
    first, last = month_range(year, month_number)
    data = StoreData(db, store, min(first, today - 8 * ONE_WEEK), last)
    return {
        "month": first.strftime("%Y-%m"),
        "days": [_calendar_day(data, day) for day in date_range(first, last)],
        "summary": data.summarize_month(year, month_number),
        "transactions": _transactions(db, data, first, last),
        "forecast": {"revenue": _forecast_revenue(data, first, last)},
        "weekday_avg": _weekday_averages(data),
    }


def _calendar_day(data: StoreData, day: date) -> dict:
    stats = data.day(day)
    expense = 0
    if day <= date.today():
        expense = round(stats.cost + stats.fee + data.fixed_costs_between(day, day))
    return {
        "date": day.isoformat(),
        "revenue": round(stats.revenue),
        "expense": expense,
        "count": stats.count,
        "off": not data.is_open(day),
    }


def _forecast_revenue(data: StoreData, first: date, last: date) -> int:
    """지금까지의 영업일 평균 매출 × 이번 달 전체 영업일. 지난달은 실제 매출을 그대로 쓴다."""
    today = date.today()
    revenue = sum(data.day(day).revenue for day in date_range(first, min(last, today)))
    if first != today.replace(day=1):
        return round(revenue)
    elapsed = sum(data.is_open(day) for day in date_range(first, today))
    remaining = sum(not data.is_off(day) for day in date_range(today + ONE_DAY, last))
    return round(revenue / elapsed * (elapsed + remaining)) if elapsed else round(revenue)


def _weekday_averages(data: StoreData) -> list[dict]:
    """최근 8주 요일별 평균 (오늘 제외)"""
    today = date.today()
    by_weekday: dict[int, list[DayStats]] = defaultdict(list)
    for day in date_range(today - 8 * ONE_WEEK, today - ONE_DAY):
        stats = data.day(day)
        if stats.count:
            by_weekday[weekday_from_sunday(day)].append(stats)

    averages = []
    for weekday in range(7):
        days = by_weekday[weekday]
        averages.append(
            {
                "weekday": weekday,
                "revenue": round(sum(day.revenue for day in days) / len(days)) if days else None,
                "count": round(sum(day.count for day in days) / len(days)) if days else None,
            }
        )
    return averages


def _metric_periods(period: str) -> tuple[str, list[date], list[date]]:
    """(표시 이름, 이번 기간, 비교 기간)"""
    today = date.today()
    if period == "d":
        return "오늘", [today], [today - ONE_DAY]
    if period == "w":
        monday = today - timedelta(days=today.weekday())
        return "이번 주", date_range(monday, today), date_range(monday - ONE_WEEK, today - ONE_WEEK)
    previous_first, previous_last = month_range(*previous_month(today.year, today.month))
    previous_end = min(previous_last, previous_first + timedelta(days=today.day - 1))
    return "이번 달", date_range(today.replace(day=1), today), date_range(previous_first, previous_end)


def _chart_buckets(period: str) -> list[tuple[str, list[date]]]:
    """그래프 칸. 일: 최근 7일, 주: 이번 주 월~일, 월: 최근 6개월"""
    today = date.today()
    if period == "m":
        months = [(today.year, today.month)]
        while len(months) < 6:
            months.insert(0, previous_month(*months[0]))
        return [
            (f"{month}월", date_range(date(year, month, 1), min(month_range(year, month)[1], today)))
            for year, month in months
        ]
    start = today - timedelta(days=today.weekday() if period == "w" else 6)
    return [(day.isoformat(), [day]) for day in date_range(start, start + 6 * ONE_DAY)]


def _in_hours(hour: int, start: int, end: int) -> bool:
    """자정을 넘기는 구간(예: 18시~2시)도 처리한다."""
    return start <= hour < end if end > start else hour >= start or hour < end


def _slot_share(store: Store, slot: tuple[int, int]) -> float:
    """영업 시간 중 해당 시간대가 차지하는 판매 비중 (추정)"""
    opens = int((store.open_time or "11:00").split(":")[0])
    closes = int((store.close_time or "21:30").split(":")[0]) or 24
    open_hours = [hour for hour in range(24) if _in_hours(hour, opens, closes)]
    total = sum(HOURLY_WEIGHT.get(hour, 1) for hour in open_hours)
    in_slot = sum(HOURLY_WEIGHT.get(hour, 1) for hour in open_hours if _in_hours(hour, *slot))
    return in_slot / total if total else 0


def _parse_slot(slot: str | None) -> tuple[int, int]:
    if slot and "-" in slot:
        start, end = slot.split("-")
        return int(start), int(end)
    return TIME_SLOTS.get(slot or "lunch", TIME_SLOTS["lunch"])


def metrics(db: Session, store: Store, period: str, slot: str | None) -> dict:
    today = date.today()
    data = StoreData(db, store, today.replace(day=1) - timedelta(days=200), today)
    label, current_days, previous_days = _metric_periods(period)
    current = data.summarize_days(current_days, fixed_cost_on_paid_date=period == "m")
    previous = data.summarize_days(previous_days, fixed_cost_on_paid_date=period == "m")
    slot_share = _slot_share(store, _parse_slot(slot))
    tables = max(1, store.tables or DEFAULT_TABLES)

    def turnover(stats: PeriodStats) -> float:
        if not stats.open_days:
            return 0
        return round(stats.hall_count / MENUS_PER_TABLE_VISIT * slot_share / tables / stats.open_days, 2)

    def revenue_ratio(amount: float) -> float:
        return round(amount / current.revenue * 100, 1) if current.revenue > 0 else 0

    def chart_point(bucket_label: str, days: list[date]) -> dict:
        if days[0] > today:
            return {"label": bucket_label, "net": None}
        stats = data.summarize_days(days)
        return {
            "label": bucket_label,
            "net": round(stats.revenue) if stats.count else None,
            "gross_profit": round(stats.gross_profit) if stats.count else None,
            "gross": round(stats.gross),
            "discount": stats.discount,
            "refund": stats.refund,
            "turnover": turnover(stats),
            "aov": stats.average_order_value,
        }

    return {
        "period": period,
        "label": label,
        "gross": round(current.gross),
        "discount": current.discount,
        "refund": current.refund,
        "net": round(current.revenue),
        "gross_profit": round(current.gross_profit),
        "gross_profit_prev": round(previous.gross_profit),
        "cost_rate": current.cost_rate,
        "cost_rate_prev": previous.cost_rate,
        "net_profit": round(current.net_profit),
        "top_menus": [
            {"menu_id": menu_id, "name": data.menu_names.get(menu_id, "?"), "qty": qty}
            for menu_id, qty in current.menu_counts.most_common(3)
        ],
        "bep": _break_even(data),
        "turnover": turnover(current),
        "turnover_estimated": True,
        "aov": current.average_order_value,
        "cost_ratio": {
            "ingredient": revenue_ratio(current.cost),
            "fixed": revenue_ratio(current.fixed_cost),
            "fee": revenue_ratio(current.fee),
            "profit": revenue_ratio(current.net_profit),
            "labor": None,
        },
        "fixed_estimated": current.fixed_cost_estimated,
        "series": [chart_point(bucket_label, days) for bucket_label, days in _chart_buckets(period)],
    }


def weekly_facts(db: Session, store: Store, day: date) -> dict:
    """주간 요약 문장에 쓸 수치"""
    data = StoreData(db, store, day - timedelta(days=20), day)
    monday = day - timedelta(days=day.weekday())
    this_week = date_range(monday, day)
    revenue = data.summarize_days(this_week).revenue
    previous_revenue = data.summarize_days(date_range(monday - ONE_WEEK, day - ONE_WEEK)).revenue

    menu_profits: dict[int, float] = defaultdict(float)
    for week_day in this_week:
        for menu_id, profit in data.day(week_day).menu_profits.items():
            menu_profits[menu_id] += profit
    best_menu_id = max(menu_profits, key=menu_profits.get, default=None)

    change = None
    if previous_revenue > 0:
        change = round((revenue - previous_revenue) / previous_revenue * 100)
    return {
        "date": day.isoformat(),
        "week_revenue": round(revenue),
        "prev_week_revenue": round(previous_revenue),
        "week_change_pct": change,
        "best_menu": data.menu_names.get(best_menu_id),
        "best_menu_profit": round(menu_profits[best_menu_id]) if best_menu_id else None,
        "today_revenue": round(data.day(day).revenue),
        "today_entered": data.day(day).count > 0,
    }

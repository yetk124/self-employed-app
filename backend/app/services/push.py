"""마감 알림 Web Push. pywebpush 와 VAPID 키가 있어야 실제로 발송된다."""

import json
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import PushSubscription, Sale, Store
from .stats import StoreData

logger = logging.getLogger(__name__)

KST = timezone(timedelta(hours=9))
REMINDER_WINDOW_MINUTES = 90
REMINDER_PAYLOAD = {
    "title": "domain",
    "body": "오늘 판매를 1분 만에 입력하고 이익을 확인하세요.",
    "url": "/app/",
}


def send_close_reminders(db: Session, now: datetime | None = None) -> int:
    """마감했지만 오늘 판매를 입력하지 않은 가게에 알림을 보낸다. 발송한 가게 수를 돌려준다."""
    now = now or datetime.now(KST)
    sent = 0
    for store in db.scalars(select(Store).where(Store.notify.is_(True))):
        if not _needs_reminder(db, store, now):
            continue
        subscriptions = db.scalars(select(PushSubscription).where(PushSubscription.store_id == store.id)).all()
        results = [_send(subscription) for subscription in subscriptions]
        sent += any(results)
        store.last_notified = now.date()
    db.commit()
    return sent


def _needs_reminder(db: Session, store: Store, now: datetime) -> bool:
    today = now.date()
    if store.last_notified == today:
        return False
    close_hour, close_minute = map(int, store.close_time.split(":"))
    minutes_since_close = (now.hour * 60 + now.minute) - (close_hour * 60 + close_minute)
    if not 0 <= minutes_since_close <= REMINDER_WINDOW_MINUTES:
        return False
    if db.scalar(select(Sale.id).where(Sale.store_id == store.id, Sale.date == today).limit(1)):
        return False
    return not StoreData(db, store, today, today).is_off(today)


def _send(subscription: PushSubscription) -> bool:
    settings = get_settings()
    if not settings.vapid_private_key:
        return False
    try:
        from pywebpush import webpush
    except ImportError:
        logger.warning("pywebpush 가 설치되지 않아 알림을 보내지 못함")
        return False
    try:
        webpush(
            subscription_info={
                "endpoint": subscription.endpoint,
                "keys": {"p256dh": subscription.p256dh, "auth": subscription.auth},
            },
            data=json.dumps(REMINDER_PAYLOAD, ensure_ascii=False),
            vapid_private_key=settings.vapid_private_key,
            vapid_claims={"sub": settings.vapid_subject},
        )
    except Exception:  # 한 기기의 발송 실패가 다른 가게 알림을 막지 않게 한다
        logger.exception("푸시 발송 실패 (subscription_id=%s)", subscription.id)
        return False
    return True

import secrets

from fastapi import APIRouter, Header
from sqlalchemy import delete, select

from ..config import get_settings
from ..deps import CurrentUser, DbSession, OptionalStoreId
from ..errors import ApiError
from ..models import Event, PushSubscription, Store
from ..schemas import EventCreate, ImportRequest, PushSubscribeRequest
from ..services.importer import import_store
from ..services.push import send_close_reminders

router = APIRouter(tags=["계정·알림"])


@router.post("/import", status_code=201)
def import_local_data(payload: ImportRequest, user: CurrentUser, db: DbSession):
    """로그인 전 기기에 저장해 둔 가게 데이터를 계정으로 옮긴다."""
    return import_store(db, user.id, payload)


@router.post("/push/subscribe")
def subscribe_push(payload: PushSubscribeRequest, store_id: OptionalStoreId, user: CurrentUser, db: DbSession):
    query = select(PushSubscription).where(PushSubscription.endpoint == payload.endpoint)
    subscription = db.scalars(query).first()
    if not subscription:
        subscription = PushSubscription(endpoint=payload.endpoint)
        db.add(subscription)
    subscription.user_id = user.id
    subscription.store_id = store_id
    subscription.p256dh = payload.keys.get("p256dh", "")
    subscription.auth = payload.keys.get("auth", "")
    db.commit()
    return {"ok": True}


@router.delete("/push/subscribe")
def unsubscribe_push(user: CurrentUser, db: DbSession):
    db.execute(delete(PushSubscription).where(PushSubscription.user_id == user.id))
    db.commit()
    return {"ok": True}


@router.post("/events")
def create_event(payload: EventCreate, store_id: OptionalStoreId, user: CurrentUser, db: DbSession):
    db.add(Event(user_id=user.id, store_id=store_id, name=payload.name, props=payload.props))
    db.commit()
    return {"ok": True}


@router.delete("/me")
def delete_account_data(user: CurrentUser, db: DbSession):
    """사용자의 모든 가게 데이터를 삭제한다. Supabase Auth 계정은 여기서 삭제되지 않는다."""
    for store in db.scalars(select(Store).where(Store.owner_id == user.id)):
        db.delete(store)
    db.execute(delete(PushSubscription).where(PushSubscription.user_id == user.id))
    db.execute(delete(Event).where(Event.user_id == user.id))
    db.commit()
    return {"ok": True}


@router.post("/internal/cron/close-reminder", include_in_schema=False)
def run_close_reminder(db: DbSession, x_cron_secret: str | None = Header(default=None)):
    secret = get_settings().cron_secret
    if not secret or not secrets.compare_digest((x_cron_secret or "").encode(), secret.encode()):
        raise ApiError(403, "FORBIDDEN", "권한이 없어요.")
    return {"sent": send_close_reminders(db)}

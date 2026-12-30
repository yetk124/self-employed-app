from fastapi import APIRouter
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..deps import CurrentStore, CurrentUser, DbSession
from ..errors import ApiError, bad_request, not_found
from ..models import Channel, Sale, Store
from ..schemas import ChannelCreate, ChannelUpdate, SettingsUpdate, StoreCreate
from ..serializers import serialize_channel, serialize_settings
from ..services import templates

router = APIRouter(tags=["가게·설정"])


@router.post("/stores", status_code=201)
def create_store(payload: StoreCreate, user: CurrentUser, db: DbSession):
    store = Store(
        owner_id=user.id,
        name=payload.name.strip(),
        biz_type=payload.biz_type,
        biz_sub=payload.biz_sub,
        open_time=payload.open_time,
        close_time=payload.close_time,
        off_weekdays=[],
    )
    db.add(store)
    db.flush()
    templates.add_default_channels(db, store)
    created = {"menus": 0, "ingredients": 0}
    if payload.use_template:
        created = templates.apply_template(db, store, payload.biz_type)
    db.commit()
    return {"id": store.id, "name": store.name, "biz_type": store.biz_type, "created": created}


@router.get("/stores")
def list_my_stores(user: CurrentUser, db: DbSession):
    stores = db.scalars(select(Store).where(Store.owner_id == user.id).order_by(Store.id))
    return {"items": [{"id": store.id, "name": store.name, "biz_type": store.biz_type} for store in stores]}


@router.get("/settings")
def get_store_settings(store: CurrentStore):
    return serialize_settings(store)


@router.put("/settings")
def update_store_settings(payload: SettingsUpdate, store: CurrentStore, db: DbSession):
    changes = payload.model_dump(exclude_unset=True)
    if any(weekday not in range(7) for weekday in changes.get("off_weekdays") or []):
        raise bad_request("휴무 요일은 0(일)~6(토)이어야 해요.")
    for field, value in changes.items():
        setattr(store, field, value)
    if "close_time" in changes:
        # 바뀐 마감 시각에 오늘 알림을 다시 보낼 수 있게 한다
        store.last_notified = None
    db.commit()
    return {"ok": True, **serialize_settings(store)}


def _get_channel(db: Session, store: Store, channel_id: int) -> Channel:
    channel = db.get(Channel, channel_id)
    if not channel or channel.store_id != store.id:
        raise not_found("채널")
    return channel


@router.get("/channels")
def list_channels(store: CurrentStore, db: DbSession):
    channels = db.scalars(select(Channel).where(Channel.store_id == store.id).order_by(Channel.id))
    return {"items": [serialize_channel(channel) for channel in channels]}


@router.post("/channels", status_code=201)
def create_channel(payload: ChannelCreate, store: CurrentStore, db: DbSession):
    channel = Channel(store_id=store.id, **payload.model_dump())
    db.add(channel)
    db.commit()
    return serialize_channel(channel)


@router.put("/channels/{channel_id}")
def update_channel(channel_id: int, payload: ChannelUpdate, store: CurrentStore, db: DbSession):
    """수수료 변경은 이후 저장하는 판매부터 적용된다."""
    channel = _get_channel(db, store, channel_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(channel, field, value)
    db.commit()
    return {"ok": True, **serialize_channel(channel)}


@router.delete("/channels/{channel_id}")
def delete_channel(channel_id: int, store: CurrentStore, db: DbSession):
    channel = _get_channel(db, store, channel_id)
    channel_count = db.scalar(select(func.count()).select_from(Channel).where(Channel.store_id == store.id))
    if channel_count <= 1:
        raise bad_request("채널이 1개만 남으면 지울 수 없어요.")
    if db.scalar(select(Sale.id).where(Sale.channel_id == channel_id).limit(1)):
        raise ApiError(409, "IN_USE", "이 채널로 저장한 판매가 있어요. 판매 기록을 먼저 지워 주세요.")
    db.delete(channel)
    db.commit()
    return {"ok": True}


@router.get("/templates")
def list_templates():
    return {"items": templates.load_templates()["biz"]}


@router.get("/templates/{biz}")
def get_template(biz: str):
    template = templates.get_template(biz)
    if not template:
        raise not_found("업종 템플릿")
    return {"biz": biz, **template}

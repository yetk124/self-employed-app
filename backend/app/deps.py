"""라우터 공용 의존성."""

from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy import select
from sqlalchemy.orm import Session

from .auth import AuthUser, current_user
from .database import get_db
from .errors import ApiError
from .models import Store

DbSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[AuthUser, Depends(current_user)]


def current_store(user: CurrentUser, db: DbSession, x_store_id: str | None = Header(default=None)) -> Store:
    """X-Store-Id 헤더의 가게. 헤더가 없으면 사용자의 첫 번째 가게를 쓴다."""
    if not x_store_id:
        store = db.scalars(select(Store).where(Store.owner_id == user.id).order_by(Store.id)).first()
        if not store:
            raise ApiError(404, "NO_STORE", "먼저 가게를 만들어 주세요. (POST /api/stores)")
        return store

    try:
        store_id = int(x_store_id)
    except ValueError as e:
        raise ApiError(400, "BAD_REQUEST", "X-Store-Id 는 숫자여야 해요.") from e
    store = db.get(Store, store_id)
    if not store:
        raise ApiError(404, "NOT_FOUND", "가게를 찾을 수 없어요.")
    if store.owner_id != user.id:
        raise ApiError(403, "FORBIDDEN", "이 가게에 접근할 수 없어요.")
    return store


def optional_store_id(x_store_id: str | None = Header(default=None)) -> int | None:
    """가게가 없어도 되는 요청용. 숫자가 아닌 값은 무시한다."""
    return int(x_store_id) if x_store_id and x_store_id.isdigit() else None


CurrentStore = Annotated[Store, Depends(current_store)]
OptionalStoreId = Annotated[int | None, Depends(optional_store_id)]

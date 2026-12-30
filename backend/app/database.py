"""DB 연결. 로컬은 SQLite, 배포 환경은 Supabase(PostgreSQL)를 쓴다."""

from collections.abc import Iterator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import get_settings


class Base(DeclarativeBase):
    pass


def _normalize_url(url: str) -> str:
    """Supabase 가 주는 postgres:// 주소를 psycopg3 드라이버용으로 바꾼다."""
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url.removeprefix(prefix)
    return url


DATABASE_URL = _normalize_url(get_settings().database_url)
IS_SQLITE = DATABASE_URL.startswith("sqlite")

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    connect_args={"check_same_thread": False} if IS_SQLITE else {},
)

if IS_SQLITE:

    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(connection, _record):
        # SQLite 는 연결마다 켜 줘야 ON DELETE CASCADE 가 동작한다
        connection.execute("PRAGMA foreign_keys=ON")


SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """없는 테이블을 만든다. Supabase 는 db/schema.sql 로 직접 생성한다."""
    from . import models  # noqa: F401

    Base.metadata.create_all(engine)

import os
from dataclasses import dataclass

os.environ.update(DATABASE_URL="sqlite:///:memory:", AUTH_MODE="dev", LLM_API_KEY="", EMBED_API_KEY="")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine, event  # noqa: E402
from sqlalchemy.orm import Session, sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app import models  # noqa: E402, F401
from app.database import Base, get_db  # noqa: E402
from main import app  # noqa: E402


@pytest.fixture
def db_session():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    event.listen(engine, "connect", lambda connection, _: connection.execute("PRAGMA foreign_keys=ON"))
    Base.metadata.create_all(engine)
    with sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)() as session:
        yield session
    engine.dispose()


@pytest.fixture
def client(db_session: Session):
    app.dependency_overrides[get_db] = lambda: db_session
    yield TestClient(app)
    app.dependency_overrides.clear()


@dataclass
class StoreFixture:
    """한식 템플릿으로 만든 가게. 이름으로 id 를 찾을 수 있다."""

    client: TestClient
    menus: dict[str, int]
    channels: dict[str, int]
    ingredients: dict[str, dict]

    def record_sales(self, day: str, menu: str, qty: int, **extra) -> dict:
        items = [{"menu_id": self.menus[menu], "channel_id": self.channels["홀"], "qty": qty}]
        response = self.client.put(f"/api/sales/{day}", json={"items": items, **extra})
        assert response.status_code == 200, response.text
        return response.json()


@pytest.fixture
def store(client: TestClient) -> StoreFixture:
    response = client.post("/api/stores", json={"name": "테스트 한식당", "biz_type": "hansik"})
    assert response.status_code == 201, response.text

    def items(path: str) -> list[dict]:
        return client.get(path).json()["items"]

    return StoreFixture(
        client=client,
        menus={menu["name"]: menu["id"] for menu in items("/api/menus")},
        channels={channel["name"]: channel["id"] for channel in items("/api/channels")},
        ingredients={ingredient["name"]: ingredient for ingredient in items("/api/ingredients")},
    )

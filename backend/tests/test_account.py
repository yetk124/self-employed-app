from datetime import date, datetime, time

import pytest

from app.models import Store
from app.services import push

from .helpers import days_ago

HEADERS = {"Authorization": "Bearer dev:newbie"}
IMPORT_PAYLOAD = {
    "store": {"name": "옮긴 가게", "biz_type": "cafe"},
    "channels": [{"key": "hall", "name": "홀"}, {"key": "takeout", "name": "포장", "fixed_fee": 300}],
    "ingredients": [
        {
            "key": "bean",
            "name": "원두",
            "unit": "g",
            "buy_price": 28000,
            "buy_qty": 1000,
            "history": [
                {"from": "2000-01-01", "buy_price": 20000, "buy_qty": 1000},
                {"from": days_ago(2), "buy_price": 28000, "buy_qty": 1000},
            ],
        }
    ],
    "menus": [{"key": "americano", "name": "아메리카노", "price": 4000, "recipe": [{"ingredient": "bean", "qty": 20}]}],
    "sales": [
        {"date": days_ago(1), "menu": "americano", "channel": "hall", "qty": 30},
        {"date": days_ago(5), "menu": "americano", "channel": "hall", "qty": 10},
        {"date": days_ago(5), "menu": "deleted-menu", "channel": "hall", "qty": 10},
    ],
}


def test_import_applies_price_valid_on_sale_date(client):
    response = client.post("/api/import", json=IMPORT_PAYLOAD, headers=HEADERS)

    assert response.status_code == 201, response.text
    assert response.json()["imported"] == {"menus": 1, "ingredients": 1, "sales_days": 2}
    recent = client.get(f"/api/sales/{days_ago(1)}", headers=HEADERS).json()
    older = client.get(f"/api/sales/{days_ago(5)}", headers=HEADERS).json()
    assert recent["items"][0]["unit_cost"] == 560
    assert older["items"][0]["unit_cost"] == 400


def test_delete_account_removes_stores(client):
    client.post("/api/import", json=IMPORT_PAYLOAD, headers=HEADERS)

    assert client.delete("/api/me", headers=HEADERS).json() == {"ok": True}
    assert client.get("/api/menus", headers=HEADERS).json()["error"]["code"] == "NO_STORE"


def test_cron_requires_secret(client):
    assert client.post("/api/internal/cron/close-reminder").status_code == 403


@pytest.mark.parametrize(
    ("now", "expected"),
    [(time(21, 29), 0), (time(21, 30), 1), (time(23, 0), 1), (time(23, 1), 0)],
)
def test_close_reminder_window(client, store, db_session, monkeypatch, now, expected):
    monkeypatch.setattr(push, "_send", lambda _: True)
    client.put("/api/settings", json={"notify": True, "close_time": "21:30"})
    store_id = str(db_session.query(Store).one().id)
    client.post(
        "/api/push/subscribe",
        json={"endpoint": "https://push.example.com/1", "keys": {}},
        headers={"X-Store-Id": store_id},
    )

    now = datetime.combine(date.today(), now)
    assert push.send_close_reminders(db_session, now) == expected
    assert push.send_close_reminders(db_session, now) == 0

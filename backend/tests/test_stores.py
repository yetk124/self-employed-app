from .helpers import days_ago


def test_create_store_applies_template(client):
    response = client.post("/api/stores", json={"name": "한식당", "biz_type": "hansik"})

    assert response.status_code == 201
    assert response.json()["created"] == {"menus": 4, "ingredients": 10}
    assert [channel["name"] for channel in client.get("/api/channels").json()["items"]] == ["홀", "포장"]


def test_update_settings(client, store):
    response = client.put("/api/settings", json={"daily_goal": 400000, "off_weekdays": [0]})

    assert response.json()["daily_goal"] == 400000
    assert response.json()["off_weekdays"] == [0]
    assert client.put("/api/settings", json={"off_weekdays": [7]}).status_code == 400


def test_channel_with_sales_cannot_be_deleted(client, store):
    store.record_sales(days_ago(0), "김치찌개", 1)

    response = client.delete(f"/api/channels/{store.channels['홀']}")

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "IN_USE"


def test_other_users_store_is_forbidden(client, store):
    store_id = client.get("/api/settings").json()["store_id"]
    other_user = {"Authorization": "Bearer dev:someone-else"}

    assert client.get("/api/menus", headers=other_user).json()["error"]["code"] == "NO_STORE"
    assert client.get("/api/menus", headers={**other_user, "X-Store-Id": str(store_id)}).status_code == 403

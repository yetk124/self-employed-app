from .helpers import days_ago


def test_margin_subtracts_cost_and_channel_fee(client, store):
    menus = {menu["name"]: menu for menu in client.get("/api/margin").json()["items"]}
    stew = menus["김치찌개"]
    margins = {margin["name"]: margin["margin"] for margin in stew["margin_by_channel"]}

    assert stew["cost"] > 0
    assert margins["홀"] == stew["price"] - stew["cost"]
    assert margins["포장"] == margins["홀"] - 300


def test_create_menu_validates_input(client, store):
    unknown_ingredient = {"name": "새 메뉴", "price": 5000, "recipe": [{"ingredient_id": 9999, "qty": 1}]}

    assert client.post("/api/menus", json={"name": "새 메뉴", "price": 0}).status_code == 422
    assert client.post("/api/menus", json=unknown_ingredient).status_code == 400


def test_deleting_sold_menu_keeps_past_sales(client, store):
    day = days_ago(1)
    revenue = store.record_sales(day, "김치찌개", 3)["totals"]["revenue"]

    client.delete(f"/api/menus/{store.menus['김치찌개']}")

    assert "김치찌개" not in [menu["name"] for menu in client.get("/api/menus").json()["items"]]
    assert client.get(f"/api/sales/{day}").json()["totals"]["revenue"] == revenue


def test_backdated_price_change_updates_only_later_sales(client, store):
    menu_id = store.menus["김치찌개"]
    original_price = store.record_sales(days_ago(6), "김치찌개", 2)["items"][0]["unit_price"]
    store.record_sales(days_ago(3), "김치찌개", 2)

    response = client.put(f"/api/menus/{menu_id}", json={"price": 12345, "valid_from": days_ago(5)})

    assert response.json()["price"] == 12345
    assert client.get(f"/api/sales/{days_ago(6)}").json()["items"][0]["unit_price"] == original_price
    assert client.get(f"/api/sales/{days_ago(3)}").json()["items"][0]["unit_price"] == 12345

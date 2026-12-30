from .helpers import days_ago


def test_ingredient_price_change_does_not_affect_past_profit(client, store):
    past = store.record_sales(days_ago(5), "김치찌개", 10)["totals"]["profit"]
    kimchi = store.ingredients["김치"]

    updated = client.put(f"/api/ingredients/{kimchi['id']}", json={"buy_price": kimchi["buy_price"] * 2}).json()

    assert "김치찌개" in [menu["name"] for menu in updated["changed_menus"]]
    assert client.get(f"/api/sales/{days_ago(5)}").json()["totals"]["profit"] == past
    assert store.record_sales(days_ago(0), "김치찌개", 10)["totals"]["profit"] < past
    assert len(client.get(f"/api/ingredients/{kimchi['id']}/price-history").json()["items"]) == 2


def test_discount_and_refund_reduce_revenue(store):
    totals = store.record_sales(days_ago(0), "김치찌개", 2, discount=1000, refund=500)["totals"]

    assert totals["revenue"] == totals["gross"] - 1500


def test_future_sales_are_rejected(client, store):
    assert client.put(f"/api/sales/{days_ago(-1)}", json={"items": []}).status_code == 400


def test_state_returns_sales_by_menu_and_channel(client, store):
    day = days_ago(3)
    store.record_sales(day, "김치찌개", 2)

    state = client.get("/api/state").json()

    assert state["sales"][day][str(store.menus["김치찌개"])][str(store.channels["홀"])] == 2
    assert all(menu["history"] and menu["recipe"] for menu in state["menus"])

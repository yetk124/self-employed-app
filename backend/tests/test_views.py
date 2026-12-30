from datetime import date

import pytest

from .helpers import days_ago


@pytest.fixture(autouse=True)
def sales(client, store):
    store.record_sales(days_ago(0), "김치찌개", 10)
    client.post("/api/fixed-costs", json={"name": "월세", "amount": 1500000, "paid_on": days_ago(0)})


def test_dashboard(client):
    dashboard = client.get("/api/dashboard").json()

    assert dashboard["month"]["revenue"] > 0
    assert dashboard["month"]["fixed"] == 1500000
    assert dashboard["bep"]["target"] > 1500000
    assert len(dashboard["week"]) == 7


def test_ledger(client):
    ledger = client.get("/api/ledger", params={"month": date.today().strftime("%Y-%m")}).json()

    today = ledger["days"][date.today().day - 1]
    assert today["count"] == 10
    assert {transaction["type"] for transaction in ledger["transactions"]} == {"sales", "fixed"}


@pytest.mark.parametrize(("period", "buckets"), [("d", 7), ("w", 7), ("m", 6)])
def test_metrics(client, period, buckets):
    metrics = client.get("/api/metrics", params={"period": period}).json()

    assert metrics["top_menus"][0]["name"] == "김치찌개"
    assert len(metrics["series"]) == buckets


def test_summary_without_llm(client):
    summary = client.get("/api/summary").json()

    assert summary["source"] == "rule"
    assert "김치찌개" in summary["text"]

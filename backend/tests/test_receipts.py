import pytest

from app.services import receipt_ai
from app.services.receipt_parser import ParsedItem, parse_text

from .helpers import days_ago

RECEIPT_TEXT = """행복식자재마트
2026-10-20 07:42
양파 3kg 6,900
대파 1kg 3,200
돈육 앞다리 2kg 25,800
깐마늘 500g 5,500
합계 41,400"""


def receipt_item(name, qty, unit, amount, action, ingredient_id=None):
    return {
        "name": name,
        "qty": qty,
        "unit": unit,
        "amount": amount,
        "action": action,
        "ingredient_id": ingredient_id,
    }


@pytest.mark.parametrize(
    ("line", "expected"),
    [
        ("양파 3kg 6,900", ParsedItem("양파", 3000, "g", 6900)),
        ("우유 1L x2 5,000원", ParsedItem("우유", 2000, "ml", 5000)),
        ("두부 2모 3,000", ParsedItem("두부", 2, "모", 3000)),
        ("원두 3,000 3 9,000", ParsedItem("원두", 3, "개", 9000)),
    ],
)
def test_parse_item_line(line, expected):
    assert parse_text(f"행복마트\n{line}").items == [expected]


def test_llm_result_fills_missing_total_from_text(monkeypatch):
    response = {"vendor": "행복마트", "items": [{"name": "양파", "qty": 3, "unit": "kg", "amount": 6900}, "잘못된 값"]}
    monkeypatch.setattr(receipt_ai, "chat_json", lambda *_: response)

    receipt, structured_by = receipt_ai.extract_receipt(RECEIPT_TEXT)

    assert structured_by == "llm"
    assert receipt.items == [ParsedItem("양파", 3000, "g", 6900)]
    assert (receipt.total, receipt.date) == (41400, "2026-10-20")


def test_parse_suggests_matching_ingredients(client, store):
    receipt = client.post("/api/receipts/parse", json={"text": RECEIPT_TEXT}).json()
    items = {item["name"]: item for item in receipt["items"]}

    assert receipt["structured_by"] == "rule"
    assert receipt["total"] == 41400
    assert items["양파"]["auto_match"] == store.ingredients["양파"]["id"]
    assert items["돈육 앞다리"]["candidates"][0]["name"] == "돼지고기 앞다리"


def test_confirm_updates_prices_and_past_costs(client, store):
    store.record_sales(days_ago(3), "제육볶음", 5)
    pork_id = store.ingredients["돼지고기 앞다리"]["id"]
    items = [
        receipt_item("돈육 앞다리", 1000, "g", 25800, "update", pork_id),
        receipt_item("깐마늘", 500, "g", 5500, "new"),
        receipt_item("비닐봉투", 1, "개", 100, "skip"),
    ]

    result = client.post("/api/receipts/confirm", json={"purchased_at": days_ago(4), "items": items}).json()

    assert (result["updated"], result["added"]) == (1, 1)
    assert result["past_changed"]["days"] == 1
    assert result["past_changed"]["profit_delta"] < 0
    receipt = client.get(f"/api/receipts/{result['receipt_id']}").json()
    assert receipt["count"] == 2
    assert receipt["total"] == 31300


def test_confirmed_match_is_reused(client, store):
    pork_id = store.ingredients["돼지고기 앞다리"]["id"]
    items = [receipt_item("돈육 앞다리", 1000, "g", 13000, "update", pork_id)]
    client.post("/api/receipts/confirm", json={"purchased_at": days_ago(0), "items": items})

    receipt = client.post("/api/receipts/parse", json={"text": "돈육 앞다리 1kg 13,000"}).json()

    assert receipt["items"][0]["candidates"][0]["score"] == 1.0


def test_confirm_rejects_unit_mismatch(client, store):
    items = [receipt_item("양파", 1, "개", 100, "update", store.ingredients["양파"]["id"])]

    response = client.post("/api/receipts/confirm", json={"purchased_at": days_ago(0), "items": items})

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "UNIT_MISMATCH"

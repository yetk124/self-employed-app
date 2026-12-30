import httpx
import pytest

from app.services import llm, ocr, receipt_ai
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
        ("양파 3kg 6,900 2 13,800", ParsedItem("양파", 6000, "g", 13800)),
        ("대파(1kg) 3,200 1 3,200", ParsedItem("대파", 1000, "g", 3200)),
        ("양파 3키로 6,900", ParsedItem("양파", 3000, "g", 6900)),
        ("돼지고기 2근 18,000", ParsedItem("돼지고기", 1200, "g", 18000)),
        ("시금치 2근 6,000", ParsedItem("시금치", 800, "g", 6000)),
        ("001 양파3kg\n8801234567890 6,900 1 6,900", ParsedItem("양파", 3000, "g", 6900)),
    ],
)
def test_parse_item_line(line, expected):
    assert parse_text(f"행복마트\n{line}").items == [expected]


def test_does_not_guess_when_names_and_amounts_are_in_separate_columns():
    text = "행복마트\n양파 3kg\n두부\n대파 1kg\n6,900\n3,000\n3,200\n합계 13,100"
    assert parse_text(text).items == []


def _word(text, x, y, width, tilt=0.0):
    """tilt 만큼 기울어진 Vision 단어. 높이는 20"""
    corners = [(x, y), (x + width, y), (x + width, y + 20), (x, y + 20)]
    vertices = [{"x": round(cx - cy * tilt), "y": round(cy + cx * tilt)} for cx, cy in corners]
    return {"symbols": [{"text": char} for char in text], "boundingBox": {"vertices": vertices}}


@pytest.mark.parametrize("tilt", [0.0, 0.08, -0.08])
def test_ocr_joins_words_on_the_same_row(tilt):
    names = [_word("양파", 0, 0, 40, tilt), _word("3kg", 60, 0, 30, tilt), _word("두부", 0, 40, 40, tilt)]
    amounts = [_word("6,900", 400, 0, 50, tilt), _word("3,000", 400, 40, 50, tilt)]
    blocks = [{"paragraphs": [{"words": words}]} for words in (names, amounts)]

    assert ocr._text_by_row({"pages": [{"blocks": blocks}]}) == "양파 3kg 6,900\n두부 3,000"


def test_llm_uses_fallback_model_when_model_is_retired(monkeypatch):
    settings = llm.get_settings().model_copy(update={"llm_api_key": "test", "llm_model": "retired"})
    monkeypatch.setattr(llm, "get_settings", lambda: settings)
    called = []

    def complete(body):
        called.append(body["model"])
        if body["model"] == "retired":
            request = httpx.Request("POST", "https://example.com")
            raise httpx.HTTPStatusError("gone", request=request, response=httpx.Response(404, request=request))
        return "{}"

    monkeypatch.setattr(llm, "_complete", complete)

    assert llm.chat("s", "u") == "{}"
    assert called == ["retired", llm.FALLBACK_MODEL]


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


def test_address_line_is_not_an_item():
    from app.services.receipt_parser import parse_text

    result = parse_text("이마트 성수점\n서울 성동구 성수이로 118\n대파 2,980\n합계 2,980")
    assert [item.name for item in result.items] == ["대파"]

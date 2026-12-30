"""LLM 으로 영수증 글자를 품목으로 정리한다."""

from .llm import chat_json
from .receipt_parser import ParsedItem, ParsedReceipt, normalize_unit, parse_text

MAX_TEXT_LENGTH = 6000

SYSTEM_PROMPT = """너는 한국 식자재 영수증을 정리하는 도우미야.
영수증 글자를 받아서 아래 JSON 만 출력해. 설명은 쓰지 마.
{"date":"YYYY-MM-DD 또는 빈 문자열","vendor":"가게 이름","total":합계 정수,
 "items":[{"name":"식자재 이름(브랜드·원산지·괄호 설명 빼고 짧게)","qty":숫자,"unit":"g|ml|개|장|모|봉|팩|단|병|마리","amount":금액 정수}]}
규칙: kg→g(×1000), L→ml(×1000), 수량 표기(x2, 2개)는 qty 에 곱해. 합계·부가세·카드 승인 줄은 items 에 넣지 마.
금액이나 양을 지어내지 마. 영수증에 없으면 그 품목은 빼."""  # noqa: E501


def extract_receipt(text: str) -> tuple[ParsedReceipt, str]:
    """(정리한 영수증, 사용한 방식 'llm' | 'rule'). LLM 이 품목을 찾지 못하면 규칙 기반 파서를 쓴다."""
    fallback = parse_text(text)
    response = chat_json(SYSTEM_PROMPT, text[:MAX_TEXT_LENGTH])
    if not isinstance(response, dict) or not isinstance(response.get("items"), list):
        return fallback, "rule"

    items = [item for row in response["items"] if (item := _parse_item(row))]
    if not items:
        return fallback, "rule"
    receipt = ParsedReceipt(
        date=str(response.get("date") or "") or fallback.date,
        vendor=str(response.get("vendor") or ""),
        total=_parse_total(response.get("total")) or fallback.total,
        items=items,
    )
    return receipt, "llm"


def _parse_total(value: object) -> int:
    try:
        return int(float(value or 0))
    except (TypeError, ValueError):
        return 0


def _parse_item(row: object) -> ParsedItem | None:
    if not isinstance(row, dict):
        return None
    try:
        qty, unit = normalize_unit(float(row.get("qty") or 1), str(row.get("unit") or "개"), str(row.get("name") or ""))
        amount = int(float(row.get("amount") or 0))
    except (TypeError, ValueError):
        return None
    name = str(row.get("name") or "").strip()
    if not name or amount <= 0:
        return None
    return ParsedItem(name, round(qty, 2), unit, amount)

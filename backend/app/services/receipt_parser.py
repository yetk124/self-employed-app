"""규칙 기반 영수증 파서. LLM 을 쓸 수 없을 때 사용한다. 앱의 lib/receipt.ts 와 규칙이 같다."""

import re
from dataclasses import dataclass, field

UNITS = ("g", "ml", "개", "장", "모", "봉", "팩", "단", "병", "마리")

DATE_PATTERN = re.compile(r"(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})")
AMOUNT_PATTERN = re.compile(r"(\d{1,3}(?:,\d{3})+|\d{3,})\s*원?\s*$")
TOTAL_PATTERN = re.compile(r"합계|총액|총\s?금액")
NON_ITEM_PATTERN = re.compile(
    r"합계|총액|총\s?금액|부가세|과세|면세|카드|승인|거스름|받은|현금|포인트|할인"
    r"|사업자|대표|전화|tel|주소|영수증|단말기|일시|번호|매출",
    re.I,
)
MULTIPLIER_PATTERN = re.compile(r"[x×*]\s*(\d+)\s*$", re.I)
QUANTITY_PATTERN = re.compile(r"(\d+(?:\.\d+)?)\s*(kg|g|ml|l|리터|개|ea|구|봉|팩|모|장|단)(?:\s+(\d{1,3}))?\s*$", re.I)
UNIT_PRICE_AND_COUNT_PATTERN = re.compile(r"(?:\d{1,3}(?:,\d{3})+|\d+)\s+(\d{1,3})$")

MAX_VENDOR_LENGTH = 24


@dataclass
class ParsedItem:
    name: str
    qty: float
    unit: str
    amount: int


@dataclass
class ParsedReceipt:
    date: str = ""
    vendor: str = ""
    total: int = 0
    items: list[ParsedItem] = field(default_factory=list)


def normalize_unit(qty: float, unit: str) -> tuple[float, str]:
    unit = unit.strip().lower()
    if unit == "kg":
        return qty * 1000, "g"
    if unit in ("l", "리터"):
        return qty * 1000, "ml"
    return qty, unit if unit in UNITS else "개"


def _to_int(number: str) -> int:
    return int(number.replace(",", ""))


def parse_text(text: str) -> ParsedReceipt:
    receipt = ParsedReceipt()
    if found := DATE_PATTERN.search(text):
        year, month, day = found.groups()
        receipt.date = f"{year}-{int(month):02d}-{int(day):02d}"

    for raw_line in text.splitlines():
        line = re.sub(r"\s+", " ", raw_line).strip()
        if not line:
            continue
        amount = AMOUNT_PATTERN.search(line)
        if amount and TOTAL_PATTERN.search(line):
            receipt.total = _to_int(amount[1])
        elif not receipt.vendor and _looks_like_vendor(line):
            receipt.vendor = line
        elif amount and not NON_ITEM_PATTERN.search(line):
            item = _parse_item(line[: amount.start()].strip(), _to_int(amount[1]))
            if item:
                receipt.items.append(item)
    return receipt


def _looks_like_vendor(line: str) -> bool:
    return len(line) <= MAX_VENDOR_LENGTH and not re.search(r"\d{3,}", line.replace(",", ""))


def _parse_item(text: str, amount: int) -> ParsedItem | None:
    """금액을 뗀 품목 줄에서 이름과 수량을 읽는다. '양파 3kg x2' → 양파, 6000g"""
    qty, unit, multiplier = 1.0, "개", 1.0
    if found := MULTIPLIER_PATTERN.search(text):
        multiplier = float(found[1])
        text = text[: found.start()].strip()
    if found := QUANTITY_PATTERN.search(text):
        qty, unit = float(found[1]), found[2]
        multiplier *= float(found[3] or 1)
        text = text[: found.start()].strip()
    elif found := UNIT_PRICE_AND_COUNT_PATTERN.search(text):
        multiplier = float(found[1])
        text = text[: found.start()].strip()

    qty, unit = normalize_unit(qty, unit)
    name = re.sub(r"^[\d\s.*#-]+", "", text)
    name = re.sub(r"[^\w\s()·]", "", name).strip()
    if not name or amount <= 0:
        return None
    return ParsedItem(name, round(qty * multiplier, 2), unit, amount)

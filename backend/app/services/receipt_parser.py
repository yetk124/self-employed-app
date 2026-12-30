"""규칙 기반 영수증 파서. LLM 을 쓸 수 없을 때 사용한다. 앱의 lib/receipt.ts 와 규칙이 같다."""

import re
from dataclasses import dataclass, field

UNITS = ("g", "ml", "개", "장", "모", "봉", "팩", "단", "병", "마리")

DATE_PATTERN = re.compile(r"(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})")
AMOUNT_PATTERN = re.compile(r"(\d{1,3}(?:,\d{3})+|\d{3,})\s*원?\s*$")
# 표 머리글 (품명 단가 수량 금액)
HEADER_PATTERN = re.compile(r"^(?:(?:no|품명|상품명|품목|규격|단가|수량|금액)[\s./|]*)+$", re.I)
LETTER_PATTERN = re.compile(r"[^\W\d_]")
TOTAL_PATTERN = re.compile(r"합계|총액|총\s?금액")
NON_ITEM_PATTERN = re.compile(
    r"합계|소계|총액|총\s?금액|부가세|과세|면세|카드|승인|거스름|받은|현금|포인트|할인"
    r"|사업자|대표|전화|tel|주소|영수증|단말기|일시|번호|매출",
    re.I,
)
# 서울 성동구 성수이로 118 같은 주소 줄
ADDRESS_PATTERN = re.compile(r"[가-힣]+(?:시|도|구|군)\s+[가-힣0-9]+(?:로|길|동)(?=\s|\d|$)")
# 도로명에 숫자가 섞인 주소 (서울시 성동구 아차산로7길 12-3)
STREET_PATTERN = re.compile(r"(?:^|\s)[가-힣]+(?:시|구|군)\s(?:.*\s)?[가-힣\d]+(?:로|길|동|리)\s*\d+(?:-\d+)?$")
MULTIPLIER_PATTERN = re.compile(r"[x×*]\s*(\d+)\s*$", re.I)
QUANTITY_PATTERN = re.compile(
    r"(\d+(?:\.\d+)?)\s*(kg|키로|킬로|g|그램|ml|l|리터|근|개|입|ea|구|봉|팩|모|장|단)\)?(?:\s+(\d{1,3}))?\s*$", re.I
)
# 양파 3kg 6,900 2 (단가, 수량)
UNIT_PRICE_AND_COUNT_PATTERN = re.compile(r"(?:^|\s)(?:\d{1,3}(?:,\d{3})+|\d{3,})\s+(\d{1,3})$")
MEAT_PATTERN = re.compile(r"고기|돈육|우육|삼겹|목살|갈비|안심|등심|앞다리|뒷다리|사태|닭")

MEAT_GEUN_GRAMS = 600
VEGETABLE_GEUN_GRAMS = 400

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


def normalize_unit(qty: float, unit: str, name: str = "") -> tuple[float, str]:
    unit = unit.strip().lower()
    if unit in ("kg", "키로", "킬로"):
        return qty * 1000, "g"
    if unit == "그램":
        return qty, "g"
    if unit == "근":
        return qty * (MEAT_GEUN_GRAMS if MEAT_PATTERN.search(name) else VEGETABLE_GEUN_GRAMS), "g"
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

    pending_name = ""  # 이름과 금액이 다른 줄에 있는 영수증의 이름 줄
    lines = [line for raw_line in text.splitlines() if (line := re.sub(r"\s+", " ", raw_line).strip())]
    has_header = False
    for line, next_line in zip(lines, [*lines[1:], ""], strict=True):
        if HEADER_PATTERN.match(line):
            # 표 머리글 위에 있는 가게 정보 줄은 품목이 아니다
            if " " in line and not has_header:
                receipt.items.clear()
                pending_name = ""
                has_header = True
            continue
        if ADDRESS_PATTERN.search(line) or STREET_PATTERN.search(line):
            continue
        amount = AMOUNT_PATTERN.search(line)
        if amount and TOTAL_PATTERN.search(line):
            receipt.total = _to_int(amount[1])
        elif not receipt.vendor and _looks_like_vendor(line):
            receipt.vendor = line
        elif amount and not NON_ITEM_PATTERN.search(line):
            text_before = line[: amount.start()].strip()
            # 금액만 있는 줄이 이어지면 열별로 읽힌 표라서 어느 이름의 금액인지 알 수 없다
            is_column = AMOUNT_PATTERN.search(next_line) and not LETTER_PATTERN.search(next_line)
            if pending_name and not is_column and not LETTER_PATTERN.search(text_before):
                text_before = f"{pending_name} {_drop_barcode(text_before)}".strip()
            item = _parse_item(text_before, _to_int(amount[1]))
            if item:
                receipt.items.append(item)
            pending_name = ""
        elif not amount and not NON_ITEM_PATTERN.search(line) and LETTER_PATTERN.search(line):
            pending_name = line
    return receipt


def _looks_like_vendor(line: str) -> bool:
    return len(line) <= MAX_VENDOR_LENGTH and not re.search(r"\d{3,}", line.replace(",", ""))


def _drop_barcode(text: str) -> str:
    return re.sub(r"^\*?\d{8,}\s*", "", text)


def _parse_item(text: str, amount: int) -> ParsedItem | None:
    """금액을 뗀 품목 줄에서 이름과 수량을 읽는다. '양파 3kg x2' → 양파, 6000g"""
    qty, unit, multiplier = 1.0, "개", 1.0
    if found := MULTIPLIER_PATTERN.search(text):
        multiplier = float(found[1])
        text = text[: found.start()].strip()
    if found := UNIT_PRICE_AND_COUNT_PATTERN.search(text):
        multiplier *= float(found[1])
        text = text[: found.start()].strip()
    if found := QUANTITY_PATTERN.search(text):
        qty, unit = float(found[1]), found[2]
        multiplier *= float(found[3] or 1)
        text = text[: found.start()].strip(" (")

    qty, unit = normalize_unit(qty, unit, text)
    name = re.sub(r"^[\d\s.*#-]+", "", text)
    name = re.sub(r"[^\w\s()·]", "", name).strip()
    if not name or amount <= 0:
        return None
    return ParsedItem(name, round(qty * multiplier, 2), unit, amount)

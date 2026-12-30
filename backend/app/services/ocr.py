"""Google Cloud Vision 으로 영수증 사진에서 글자를 읽는다."""

import base64
import logging
import math
from statistics import median

import httpx

from ..config import get_settings
from ..errors import ApiError

logger = logging.getLogger(__name__)

VISION_URL = "https://vision.googleapis.com/v1/images:annotate"


def read_image(data: bytes) -> str:
    api_key = get_settings().google_vision_api_key
    if not api_key:
        raise ApiError(502, "OCR_FAILED", "아직 OCR 이 설정되지 않았어요. 글자로 붙여넣어 주세요.")

    body = {
        "requests": [
            {
                "image": {"content": base64.b64encode(data).decode()},
                "features": [{"type": "DOCUMENT_TEXT_DETECTION"}],
                "imageContext": {"languageHints": ["ko"]},
            }
        ]
    }
    try:
        response = httpx.post(VISION_URL, headers={"X-Goog-Api-Key": api_key}, json=body, timeout=30)
        response.raise_for_status()
        result = response.json()["responses"][0]
    except (httpx.HTTPError, ValueError, KeyError, IndexError) as e:
        logger.warning("Vision API 호출 실패: %s", e)
        raise ApiError(502, "OCR_FAILED", "영수증 글자를 읽지 못했어요. 다시 찍거나 글자로 붙여넣어 주세요.") from e
    if "error" in result:
        logger.warning("Vision API 오류 응답: %s", result["error"])
        raise ApiError(502, "OCR_FAILED", "영수증 글자를 읽지 못했어요.")
    annotation = result.get("fullTextAnnotation", {})
    return _text_by_row(annotation) or annotation.get("text", "")


def _text_by_row(annotation: dict) -> str:
    """단어 위치를 보고 같은 높이의 단어를 한 줄로 잇는다.

    Vision 의 text 는 덩어리별로 읽어서, 표 모양 영수증은 이름과 금액이 서로 떨어져 나온다.
    """
    words = [
        ("".join(symbol.get("text", "") for symbol in word.get("symbols", [])), word["boundingBox"]["vertices"])
        for page in annotation.get("pages", [])
        for block in page.get("blocks", [])
        for paragraph in block.get("paragraphs", [])
        for word in paragraph.get("words", [])
        if len(word.get("boundingBox", {}).get("vertices", [])) == 4
    ]
    if not words:
        return ""

    # 비스듬히 찍은 사진은 글자가 기운 만큼 좌표를 되돌린 뒤 높이를 비교한다. 좌표가 0이면 응답에서 빠진다
    points = [[(v.get("x", 0), v.get("y", 0)) for v in vertices] for _, vertices in words]
    angle = median(math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) for p in points)
    cos, sin = math.cos(-angle), math.sin(-angle)
    boxes = []
    for (text, _), corners in zip(words, points, strict=True):
        xs = [x * cos - y * sin for x, y in corners]
        ys = [x * sin + y * cos for x, y in corners]
        boxes.append((sum(ys) / 4, min(xs), max(xs), max(ys) - min(ys), text))

    rows: list[list[tuple]] = []
    for box in sorted(boxes):
        if rows and box[0] - rows[-1][-1][0] < min(box[3], rows[-1][-1][3]) * 0.5:
            rows[-1].append(box)
        else:
            rows.append([box])
    return "\n".join(_join_words(sorted(row, key=lambda box: box[1])) for row in rows)


def _join_words(row: list[tuple]) -> str:
    """붙어 있던 글자(6 , 900 / 3 kg)는 띄우지 않고 잇는다."""
    line = row[0][4]
    for previous, current in zip(row, row[1:], strict=False):
        gap = current[1] - previous[2]
        line += ("" if gap < current[3] * 0.2 else " ") + current[4]
    return line

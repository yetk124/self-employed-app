"""Google Cloud Vision 으로 영수증 사진에서 글자를 읽는다."""

import base64
import logging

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
    return result.get("fullTextAnnotation", {}).get("text", "")

"""OpenAI 호환 chat completions 호출. 키가 없거나 호출이 실패하면 None 을 돌려준다."""

import json
import logging

import httpx

from ..config import get_settings

logger = logging.getLogger(__name__)

# 기본 모델이 과부하 상태이거나 종료됐을 때(404) 한 번 더 시도할 모델
FALLBACK_MODEL = "gemini-3.5-flash-lite"
RETRYABLE_STATUS = {404, 429, 500, 502, 503, 504}
TIMEOUT_SECONDS = 60


def chat(system: str, user: str, json_mode: bool = False, max_tokens: int = 4000) -> str | None:
    settings = get_settings()
    if not settings.llm_enabled:
        return None

    body: dict = {
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        "temperature": 0.1,
        "max_tokens": max_tokens,
        # 추론에 토큰을 많이 쓰면 max_tokens 안에서 답변이 잘릴 수 있다
        "reasoning_effort": "low",
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}

    for model in dict.fromkeys([settings.llm_model, FALLBACK_MODEL]):
        try:
            return _complete({**body, "model": model})
        except httpx.HTTPStatusError as e:
            logger.warning("LLM 응답 오류 (model=%s, status=%s)", model, e.response.status_code)
            if e.response.status_code not in RETRYABLE_STATUS:
                return None
        except httpx.TimeoutException:
            logger.warning("LLM 응답 시간 초과 (model=%s)", model)
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as e:
            logger.warning("LLM 호출 실패 (model=%s): %s", model, e)
            return None
    return None


def _complete(body: dict) -> str | None:
    settings = get_settings()
    response = httpx.post(
        settings.llm_base_url.rstrip("/") + "/chat/completions",
        headers={"Authorization": f"Bearer {settings.llm_api_key}"},
        json=body,
        timeout=TIMEOUT_SECONDS,
    )
    response.raise_for_status()
    return response.json()["choices"][0]["message"]["content"]


def chat_json(system: str, user: str) -> dict | None:
    content = chat(system, user, json_mode=True)
    if not content:
        return None
    try:
        return json.loads(content.strip().removeprefix("```json").removesuffix("```").strip())
    except json.JSONDecodeError:
        logger.warning("LLM 응답이 올바른 JSON 이 아님")
        return None

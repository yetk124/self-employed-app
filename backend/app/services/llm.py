"""LLM 호출 (OpenAI 호환 /chat/completions). Gemini·Groq·OpenAI 모두 이 형식을 지원해요.

LLM_API_KEY 가 없으면 None 을 돌려주고, 부르는 쪽이 규칙 기반으로 대신해요.
"""

import json
import logging

import httpx

from ..config import get_settings

log = logging.getLogger(__name__)


# 기본 모델이 붐비면(503·429·시간 초과) 이 모델로 한 번 더 시도
FALLBACK_MODEL = "gemini-3.5-flash-lite"
RETRY_STATUS = {429, 500, 502, 503, 504}


def _post(s, body: dict) -> str | None:
    r = httpx.post(s.llm_base_url.rstrip("/") + "/chat/completions", headers={"Authorization": f"Bearer {s.llm_api_key}"}, json=body, timeout=60)
    r.raise_for_status()
    return r.json()["choices"][0]["message"]["content"]


def chat(system: str, user: str, json_mode: bool = False, max_tokens: int = 4000) -> str | None:
    s = get_settings()
    if not s.llm_on:
        return None
    body: dict = {
        "model": s.llm_model,
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
        "temperature": 0.1,
        "max_tokens": max_tokens,
        # 3.x Flash 는 생각(thinking)에 토큰을 써서 답이 잘릴 수 있어 낮게 둠
        "reasoning_effort": "low",
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    models = [s.llm_model] + ([FALLBACK_MODEL] if s.llm_model != FALLBACK_MODEL else [])
    for i, model in enumerate(models):
        body["model"] = model
        try:
            return _post(s, body)
        except httpx.HTTPStatusError as e:
            log.warning("LLM 호출 실패(%s): %s", model, e.response.status_code)
            if e.response.status_code not in RETRY_STATUS:
                return None
        except httpx.TimeoutException:
            log.warning("LLM 시간 초과(%s)", model)
        except Exception as e:  # noqa: BLE001  (실패하면 규칙 기반으로 대신)
            log.warning("LLM 호출 실패(%s): %s", model, e)
            return None
        if i + 1 < len(models):
            log.warning("→ %s 로 다시 시도", models[i + 1])
    return None


def chat_json(system: str, user: str) -> dict | None:
    out = chat(system, user, json_mode=True)
    if not out:
        return None
    try:
        return json.loads(out.strip().removeprefix("```json").removesuffix("```").strip())
    except json.JSONDecodeError:
        log.warning("LLM JSON 파싱 실패")
        return None

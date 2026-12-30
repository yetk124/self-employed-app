"""식자재 이름 임베딩.

임베딩 API 가 설정돼 있지 않으면 글자 n-gram 해시 벡터를 쓴다. 두 방식의 정확도는
scripts/eval_matching.py 로 비교한다.
"""

import hashlib
import math
import re

import httpx

from ..config import get_settings

LOCAL_MODEL = "local-ngram-256"
LOCAL_DIMENSIONS = 256


def model_name() -> str:
    settings = get_settings()
    return settings.embed_model if settings.embedding_enabled else LOCAL_MODEL


def normalize_name(name: str) -> str:
    """비교에 방해되는 괄호 설명과 수량을 뺀다. '양파(국내산) 3kg' → '양파'"""
    name = re.sub(r"\(.*?\)|\[.*?\]", " ", name)
    name = re.sub(r"\d+(\.\d+)?\s*(kg|g|ml|l|개|구|봉|팩|모|장|단|망|박스|box)?", " ", name, flags=re.I)
    return re.sub(r"\s+", " ", name).strip().lower()


def _embed_locally(text: str) -> list[float]:
    chars = normalize_name(text).replace(" ", "")
    ngrams = [chars[i : i + n] for n in (1, 2, 3) for i in range(len(chars) - n + 1)] or [chars]
    vector = [0.0] * LOCAL_DIMENSIONS
    for ngram in ngrams:
        bucket = int(hashlib.md5(ngram.encode()).hexdigest(), 16) % LOCAL_DIMENSIONS
        vector[bucket] += 1.0 + 0.5 * (len(ngram) - 1)  # 길게 겹칠수록 가중치를 준다
    norm = math.hypot(*vector) or 1.0
    return [value / norm for value in vector]


def embed(texts: list[str]) -> list[list[float]]:
    settings = get_settings()
    if not settings.embedding_enabled:
        return [_embed_locally(text) for text in texts]
    response = httpx.post(
        settings.embed_base_url.rstrip("/") + "/embeddings",
        headers={"Authorization": f"Bearer {settings.embed_api_key}"},
        json={"model": settings.embed_model, "input": [normalize_name(text) or text for text in texts]},
        timeout=20,
    )
    response.raise_for_status()
    return [row["embedding"] for row in response.json()["data"]]


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    norm = (math.hypot(*a) or 1.0) * (math.hypot(*b) or 1.0)
    return sum(x * y for x, y in zip(a, b, strict=True)) / norm

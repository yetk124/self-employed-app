"""영수증 품목 이름을 가게 식자재와 연결한다.

점수는 임베딩 유사도와 문자열 유사도의 가중 평균이다. 표준 식자재 사전으로 이름을 정규화해 함께 비교하고,
사용자가 이전에 직접 연결한 이름이면 1.0 을 준다. 가게당 식자재가 수십 개 수준이라 메모리에서 전부 비교한다.
"""

from dataclasses import dataclass
from difflib import SequenceMatcher

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import Ingredient, IngredientAlias, IngredientDictionary
from .embeddings import cosine_similarity, embed, model_name, normalize_name

VECTOR_WEIGHT = 0.6
TEXT_WEIGHT = 0.4

PARTIAL_MATCH_SCORE = 0.85  # 한쪽 이름이 다른 쪽을 포함할 때의 최소 점수
NEAR_EXACT_SCORE = 0.95
DICTIONARY_THRESHOLD = 0.75

# 자동 연결은 2위와 점수 차이가 충분하거나, 1위 점수가 확실할 때만 한다
AUTO_PICK_MIN_GAP = 0.05
AUTO_PICK_CERTAIN_SCORE = 0.97


@dataclass
class Candidate:
    ingredient_id: int
    name: str
    score: float


def _compact(name: str) -> str:
    return normalize_name(name).replace(" ", "")


def _text_similarity(a: str, b: str) -> float:
    a, b = _compact(a), _compact(b)
    if not a or not b:
        return 0.0
    if a == b:
        return 1.0
    ratio = SequenceMatcher(None, a, b).ratio()
    return max(ratio, PARTIAL_MATCH_SCORE) if a in b or b in a else ratio


def _ensure_embeddings(db: Session, ingredients: list[Ingredient]) -> None:
    """임베딩이 없거나 다른 모델로 계산된 식자재만 다시 계산한다."""
    model = model_name()
    stale = [i for i in ingredients if not i.embedding or i.embedding_model != model]
    if not stale:
        return
    for ingredient, vector in zip(stale, embed([i.name for i in stale]), strict=True):
        ingredient.embedding = vector
        ingredient.embedding_model = model
    db.flush()


def _standard_name(dictionary: list[IngredientDictionary], name: str, vector: list[float]) -> str | None:
    """표준 사전에서 가장 가까운 이름을 찾는다. '깐마늘' → '마늘'"""
    best_name, best_score = None, 0.0
    for entry in dictionary:
        score = max(_text_similarity(name, known) for known in [entry.name, *(entry.aliases or [])])
        if entry.embedding and entry.embedding_model == model_name():
            score = max(score, cosine_similarity(vector, entry.embedding) * 0.9)
        if score > best_score:
            best_name, best_score = entry.name, score
    return best_name if best_score >= DICTIONARY_THRESHOLD else None


def _score(name: str, vector: list[float], standard_name: str | None, ingredient: Ingredient) -> float:
    text_score = _text_similarity(name, ingredient.name)
    if standard_name:
        text_score = max(text_score, _text_similarity(standard_name, ingredient.name) * 0.95)
    vector_score = cosine_similarity(vector, ingredient.embedding or [])
    score = VECTOR_WEIGHT * vector_score + TEXT_WEIGHT * text_score
    if text_score >= NEAR_EXACT_SCORE:
        score = max(score, text_score)
    return min(1.0, score)


def match(db: Session, store_id: int, names: list[str], limit: int = 3) -> list[list[Candidate]]:
    """품목 이름마다 점수가 높은 식자재 후보를 limit 개까지 돌려준다."""
    ingredients = list(db.scalars(select(Ingredient).where(Ingredient.store_id == store_id)))
    if not ingredients or not names:
        return [[] for _ in names]
    _ensure_embeddings(db, ingredients)
    dictionary = list(db.scalars(select(IngredientDictionary)))
    aliases = {
        alias.alias: alias.ingredient_id
        for alias in db.scalars(select(IngredientAlias).where(IngredientAlias.store_id == store_id))
    }

    results = []
    for name, vector in zip(names, embed(names), strict=True):
        standard_name = _standard_name(dictionary, name, vector)
        learned_id = aliases.get(normalize_name(name))
        candidates = []
        for ingredient in ingredients:
            score = 1.0 if ingredient.id == learned_id else _score(name, vector, standard_name, ingredient)
            candidates.append(Candidate(ingredient.id, ingredient.name, round(score, 3)))
        candidates.sort(key=lambda candidate: candidate.score, reverse=True)
        results.append(candidates[:limit])
    return results


def auto_pick(candidates: list[Candidate]) -> int | None:
    if not candidates:
        return None
    best = candidates[0]
    if best.score < get_settings().match_auto_threshold:
        return None
    runner_up_score = candidates[1].score if len(candidates) > 1 else 0
    is_clear = best.score - runner_up_score >= AUTO_PICK_MIN_GAP or best.score >= AUTO_PICK_CERTAIN_SCORE
    return best.ingredient_id if is_clear else None


def learn_alias(db: Session, store_id: int, item_name: str, ingredient_id: int) -> None:
    """사용자가 확정한 연결을 저장해 다음 영수증부터 바로 적용한다."""
    alias = normalize_name(item_name)
    if not alias:
        return
    query = select(IngredientAlias).where(IngredientAlias.store_id == store_id, IngredientAlias.alias == alias)
    row = db.scalars(query).first()
    if row:
        row.ingredient_id = ingredient_id
    else:
        db.add(IngredientAlias(store_id=store_id, alias=alias, ingredient_id=ingredient_id))

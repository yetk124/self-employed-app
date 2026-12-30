"""표준 식자재 사전(app/data/ingredient_dictionary.json)을 DB 에 저장한다.

python -m scripts.seed_dictionary
"""

import json
from pathlib import Path

from sqlalchemy import select

from app.database import SessionLocal, init_db
from app.models import IngredientDictionary
from app.services.embeddings import embed, model_name

DICTIONARY_PATH = Path(__file__).resolve().parent.parent / "app" / "data" / "ingredient_dictionary.json"


def main() -> None:
    init_db()
    rows = json.loads(DICTIONARY_PATH.read_text(encoding="utf-8"))
    vectors = embed([" ".join([row["name"], *row["aliases"]]) for row in rows])
    with SessionLocal() as db:
        existing = {entry.name: entry for entry in db.scalars(select(IngredientDictionary))}
        for row, vector in zip(rows, vectors, strict=True):
            entry = existing.get(row["name"]) or IngredientDictionary(name=row["name"])
            entry.aliases = row["aliases"]
            entry.default_unit = row["default_unit"]
            entry.embedding = vector
            entry.embedding_model = model_name()
            db.add(entry)
        db.commit()
    print(f"사전 {len(rows)}개 저장 (임베딩: {model_name()})")


if __name__ == "__main__":
    main()

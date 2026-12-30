"""app/data/eval_matching.json 으로 식자재 매칭 정확도를 측정한다.

python -m scripts.eval_matching

expected 가 null 인 항목은 가게에 없는 식자재로, 자동 연결하지 않아야 정답이다.
"""

import json
import os
import time
from pathlib import Path

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")

from app.database import SessionLocal, init_db  # noqa: E402
from app.models import Store  # noqa: E402
from app.services import matcher, templates  # noqa: E402
from scripts.seed_dictionary import main as seed_dictionary  # noqa: E402

CASES_PATH = Path(__file__).resolve().parent.parent / "app" / "data" / "eval_matching.json"


def main() -> None:
    cases = json.loads(CASES_PATH.read_text(encoding="utf-8"))
    init_db()
    seed_dictionary()
    with SessionLocal() as db:
        store = Store(owner_id="eval", name="평가용", biz_type="hansik", off_weekdays=[])
        db.add(store)
        db.flush()
        templates.apply_template(db, store, "hansik")
        started = time.perf_counter()
        results = matcher.match(db, store.id, [case["name"] for case in cases])
        elapsed_ms = (time.perf_counter() - started) * 1000

    top1 = top3 = picked = picked_correct = 0
    for case, candidates in zip(cases, results, strict=True):
        expected = case["expected"]
        names = [candidate.name for candidate in candidates]
        auto_picked = matcher.auto_pick(candidates) is not None
        if expected is None:
            in_top1 = in_top3 = not auto_picked
        else:
            in_top1, in_top3 = expected in names[:1], expected in names
        top1 += in_top1
        top3 += in_top3
        picked += auto_picked
        picked_correct += auto_picked and names[0] == expected

        best = f"{names[0]:<10} ({candidates[0].score:.2f})" if candidates else "-"
        print(
            f"{'O' if in_top1 else 'X'} {case['name']:<16} → {best} "
            f"자동={'예' if auto_picked else '아니오'}  정답: {expected or '새 식자재'}"
        )

    total = len(cases)
    print(
        f"\nTop-1 {top1 / total:.0%} · Top-3 {top3 / total:.0%} · "
        f"자동 선택 {picked}/{total} (그중 정답 {picked_correct}) · {elapsed_ms:.0f}ms"
    )


if __name__ == "__main__":
    main()

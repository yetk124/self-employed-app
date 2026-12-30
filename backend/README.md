# domain 백엔드

외식업 메뉴별 마진 관리 앱의 API 서버. FastAPI, SQLAlchemy, Supabase(PostgreSQL).

## 로컬 실행

```bash
cd backend
python -m venv venv
source venv/bin/activate             # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                 # Windows: copy .env.example .env
python -m scripts.seed_dictionary    # 표준 식자재 사전 저장 (최초 1회)
uvicorn main:app --reload
```

- API 문서: http://localhost:8000/docs
- 기본 설정은 SQLite(`dev.db`)와 개발용 로그인(`AUTH_MODE=dev`)이라 Supabase 없이 실행된다.
- 프론트엔드와 연결하려면 `frontend/.env` 에 `VITE_API_BASE=http://localhost:8000` 을 넣는다.

## 테스트

```bash
pytest
ruff check . && ruff format --check .
python -m scripts.eval_matching      # 식자재 매칭 정확도 (Top-1 / Top-3)
```

## 구조

| 경로 | 역할 |
| --- | --- |
| `main.py` | 앱 생성, CORS, 라우터 등록 |
| `app/routers/` | HTTP 요청·응답 |
| `app/services/` | 가격 이력, 집계, 영수증 처리, 외부 API 호출 |
| `app/serializers.py` | 모델 → 응답 변환 |
| `app/schemas.py` | 요청 스키마 |
| `app/models.py` | DB 테이블 |
| `app/data/` | 업종 템플릿, 식자재 사전, 매칭 평가 데이터 |
| `db/schema.sql` | Supabase 테이블 생성 SQL (`python -m scripts.gen_schema` 로 생성) |

## 도메인 규칙

- **가격 이력**: 단가, 판매가, 레시피는 `valid_from` 과 함께 이력으로 쌓는다. 판매를 저장할 때 그날 유효한 값을 `unit_price`, `unit_cost`, `fee` 로 함께 저장한다. 과거 날짜의 영수증을 저장하면 그 이후 판매의 원가를 다시 계산하고 바뀐 이익을 `past_changed` 로 돌려준다.
- **메뉴 삭제**: 판매 기록이 있는 메뉴는 삭제하지 않고 숨긴다(`archived`).
- **식자재 매칭**: 0.6 × 임베딩 유사도 + 0.4 × 문자열 유사도. 사용자가 확정한 연결은 저장해 두고 다음부터 1.0 으로 처리한다.
- **LLM 대체 동작**: `LLM_API_KEY` 가 없거나 호출이 실패하면 영수증은 규칙 기반 파서로, 요약은 고정 문장으로 처리한다.

## 배포 (Render + Supabase)

1. Supabase SQL Editor 에서 `db/schema.sql` 을 실행한다.
2. Render Web Service 를 만든다.
   - Root Directory: `backend`
   - Build: `pip install -r requirements.txt`
   - Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - 환경변수: `DATABASE_URL`, `AUTH_MODE=supabase`, `SUPABASE_URL`, `CORS_ORIGINS`. 필요하면 `GOOGLE_VISION_API_KEY`, `LLM_API_KEY`
3. 배포 후 Render Shell 에서 `python -m scripts.seed_dictionary` 를 한 번 실행한다.
4. 마감 알림을 쓰려면 Render Cron Job 으로 5분마다 호출한다.

   ```bash
   curl -X POST -H "X-Cron-Secret: $CRON_SECRET" https://<서버>/api/internal/cron/close-reminder
   ```

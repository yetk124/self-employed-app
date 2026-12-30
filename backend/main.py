from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.config import get_settings
from app.database import init_db
from app.errors import register_error_handlers
from app.routers import account, fixed_costs, ingredients, menus, receipts, sales, stores, sync, views

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


def _wildcard_origin_regex(origins: list[str]) -> str | None:
    """'https://*.vercel.app' 처럼 와일드카드가 있는 주소를 정규식으로 바꾼다."""
    patterns = [origin.replace(".", r"\.").replace("*", "[^/]+") for origin in origins if "*" in origin]
    return "|".join(patterns) or None


app = FastAPI(title="domain API", version="0.1.0", description="외식업 메뉴별 마진 관리 API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin for origin in settings.cors_origin_list if "*" not in origin],
    allow_origin_regex=_wildcard_origin_regex(settings.cors_origin_list),
    allow_methods=["*"],
    allow_headers=["*"],
)
register_error_handlers(app)

api = APIRouter(prefix="/api")


@api.get("/health", tags=["기타"])
def health():
    return {
        "status": "ok",
        "auth_mode": settings.auth_mode,
        "llm": settings.llm_enabled,
        "embed": settings.embedding_enabled,
        "ocr": bool(settings.google_vision_api_key),
    }


for module in (stores, ingredients, menus, sales, fixed_costs, views, receipts, account, sync):
    api.include_router(module.router)
app.include_router(api)


@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse("/docs")

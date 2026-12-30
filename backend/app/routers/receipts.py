import uuid
from datetime import date

from fastapi import APIRouter, Request
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from starlette.datastructures import UploadFile

from ..deps import CurrentStore, DbSession
from ..errors import ApiError, bad_request, not_found
from ..models import Receipt
from ..schemas import ReceiptConfirm, ReceiptTextInput
from ..serializers import serialize_receipt, serialize_receipt_detail
from ..services import ocr
from ..services.receipts import analyze_receipt, save_receipt

router = APIRouter(prefix="/receipts", tags=["영수증"])

MAX_IMAGE_BYTES = 8 * 1024 * 1024
RECEIPT_LIMIT = 50


@router.post("/parse")
async def parse_receipt(request: Request, store: CurrentStore, db: DbSession):
    """영수증을 품목으로 정리하고 식자재 후보를 찾는다. 사진(multipart file)이나 {"text": ...} 를 받는다."""
    content_type = request.headers.get("content-type", "")
    if not content_type.startswith("multipart/form-data"):
        text = await _read_text(request)
        return analyze_receipt(db, store, text, image_path=None)

    text = ocr.read_image(await _read_image(request))
    if not text.strip():
        raise ApiError(502, "OCR_FAILED", "글자를 찾지 못했어요. 영수증을 네모 안에 맞춰 다시 찍어 주세요.")
    # TODO: 원본 사진을 Supabase Storage 에 업로드. 지금은 저장될 경로만 발급한다
    image_path = f"receipts/{store.id}/{date.today().isoformat()}/{uuid.uuid4().hex[:8]}.jpg"
    return analyze_receipt(db, store, text, image_path)


async def _read_text(request: Request) -> str:
    try:
        return ReceiptTextInput.model_validate_json(await request.body()).text
    except ValidationError as e:
        raise bad_request('사진(file) 또는 {"text": "..."} 를 보내 주세요.') from e


async def _read_image(request: Request) -> bytes:
    form = await request.form()
    file = form.get("file")
    if not isinstance(file, UploadFile):
        raise bad_request("사진 파일(file)을 보내 주세요.")
    data = await file.read()
    if len(data) > MAX_IMAGE_BYTES:
        raise bad_request("사진이 너무 커요. 8MB 이하로 보내 주세요.")
    return data


@router.post("/confirm")
def confirm_receipt(payload: ReceiptConfirm, store: CurrentStore, db: DbSession):
    """사용자가 확인한 영수증을 저장하고 식자재 단가에 반영한다."""
    return save_receipt(db, store, payload)


@router.get("")
def list_receipts(store: CurrentStore, db: DbSession):
    query = (
        select(Receipt)
        .where(Receipt.store_id == store.id)
        .options(selectinload(Receipt.items))
        .order_by(Receipt.purchased_at.desc(), Receipt.id.desc())
        .limit(RECEIPT_LIMIT)
    )
    receipts = db.scalars(query).all()
    fields_total = sum(receipt.fields_total for receipt in receipts)
    fields_edited = sum(receipt.fields_edited for receipt in receipts)
    return {
        "items": [serialize_receipt(receipt) for receipt in receipts],
        "ocr_edit_rate": round(fields_edited / fields_total, 3) if fields_total else 0.0,
    }


@router.get("/{receipt_id}")
def get_receipt(receipt_id: int, store: CurrentStore, db: DbSession):
    receipt = db.get(Receipt, receipt_id, options=[selectinload(Receipt.items)])
    if not receipt or receipt.store_id != store.id:
        raise not_found("영수증")
    return serialize_receipt_detail(receipt)

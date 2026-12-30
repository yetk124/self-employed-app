"""API 요청 스키마. 금액은 원 단위 정수로 받는다."""

from datetime import date
from typing import Literal

from pydantic import AliasChoices, BaseModel, Field

Unit = Literal["g", "ml", "개", "장", "모", "봉", "팩", "단", "병", "마리"]


class StoreCreate(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    biz_type: str = "etc"
    biz_sub: str | None = None
    open_time: str = "11:00"
    close_time: str = "21:30"
    use_template: bool = True


class SettingsUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=40)
    biz_type: str | None = None
    biz_sub: str | None = None
    open_time: str | None = None
    close_time: str | None = None
    daily_goal: int | None = Field(default=None, ge=0)
    tables: int | None = Field(default=None, ge=0)
    off_weekdays: list[int] | None = None
    notify: bool | None = None


class ChannelCreate(BaseModel):
    name: str = Field(min_length=1, max_length=20)
    fee_rate: float = Field(default=0, ge=0, le=100)
    fixed_fee: int = Field(default=0, ge=0)


class ChannelUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=20)
    fee_rate: float | None = Field(default=None, ge=0, le=100)
    fixed_fee: int | None = Field(default=None, ge=0)


class IngredientCreate(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    unit: Unit
    buy_price: int = Field(gt=0)
    buy_qty: float = Field(gt=0)
    image_url: str | None = None


class IngredientUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=40)
    unit: Unit | None = None
    buy_price: int | None = Field(default=None, gt=0)
    buy_qty: float | None = Field(default=None, gt=0)
    image_url: str | None = None
    valid_from: date | None = None


class RecipeItemInput(BaseModel):
    ingredient_id: int
    qty: float = Field(gt=0)


class MenuCreate(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    price: int = Field(gt=0)
    image_url: str | None = None
    recipe: list[RecipeItemInput] = []


class MenuUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=40)
    price: int | None = Field(default=None, gt=0)
    image_url: str | None = None
    recipe: list[RecipeItemInput] | None = None
    valid_from: date | None = None


class SaleInput(BaseModel):
    menu_id: int
    channel_id: int
    qty: int = Field(ge=0)


class DailySalesUpdate(BaseModel):
    items: list[SaleInput]
    discount: int = Field(default=0, ge=0)
    refund: int = Field(default=0, ge=0)


class AdjustmentUpdate(BaseModel):
    discount: int = Field(default=0, ge=0)
    refund: int = Field(default=0, ge=0)


class OffDayUpdate(BaseModel):
    status: Literal["off", "open"] | None


class FixedCostCreate(BaseModel):
    name: str = Field(min_length=1, max_length=30)
    amount: int = Field(gt=0)
    paid_on: date


class FixedCostUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=30)
    amount: int | None = Field(default=None, gt=0)
    paid_on: date | None = None


class ReceiptTextInput(BaseModel):
    text: str = Field(min_length=1, max_length=20000)


class ReceiptItemInput(BaseModel):
    name: str
    qty: float = Field(ge=0)
    unit: str
    amount: int = Field(ge=0)
    action: Literal["update", "new", "skip"]
    ingredient_id: int | str | None = None


class ReceiptConfirm(BaseModel):
    purchased_at: date
    vendor: str = ""
    total: int = 0
    ocr_source: str = "text"
    image_path: str | None = None
    raw_text: str | None = None
    fields_total: int = 0
    fields_edited: int = 0
    items: list[ReceiptItemInput]


class PushSubscribeRequest(BaseModel):
    endpoint: str
    keys: dict[str, str]


class EventCreate(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    props: dict = {}


# 기기에만 저장돼 있던 데이터를 서버로 옮길 때 쓴다. key 는 기기에서 쓰던 문자열 id.
class ImportRecipeItem(BaseModel):
    ingredient: str
    qty: float


class ImportIngredientPrice(BaseModel):
    valid_from: date = Field(validation_alias=AliasChoices("from", "valid_from"))
    buy_price: int
    buy_qty: float


class ImportIngredient(BaseModel):
    key: str
    name: str
    unit: str
    buy_price: int
    buy_qty: float
    history: list[ImportIngredientPrice] = []


class ImportMenuVersion(BaseModel):
    valid_from: date = Field(validation_alias=AliasChoices("from", "valid_from"))
    price: int
    recipe: list[ImportRecipeItem] = []


class ImportMenu(BaseModel):
    key: str
    name: str
    price: int
    recipe: list[ImportRecipeItem] = []
    history: list[ImportMenuVersion] = []


class ImportChannel(BaseModel):
    key: str
    name: str
    fee_rate: float = 0
    fixed_fee: int = 0


class ImportSale(BaseModel):
    date: date
    menu: str
    channel: str
    qty: int


class ImportAdjustment(BaseModel):
    date: date
    discount: int = 0
    refund: int = 0


class ImportOffDay(BaseModel):
    date: date
    status: Literal["off", "open"]


class ImportRequest(BaseModel):
    store: StoreCreate
    channels: list[ImportChannel] = []
    ingredients: list[ImportIngredient] = []
    menus: list[ImportMenu] = []
    sales: list[ImportSale] = []
    adjustments: list[ImportAdjustment] = []
    off_days: list[ImportOffDay] = []
    fixed_costs: list[FixedCostCreate] = []
    daily_goal: int | None = None
    tables: int | None = None
    off_weekdays: list[int] = []

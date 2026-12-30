/** API 요청·응답 타입 (backend/app/schemas.py, serializers.py) */

export interface ApiError {
  error: { code: string; message: string }
}

export interface ReceiptParseRes {
  image_path: string
  date: string
  vendor: string
  total: number
  structured_by: 'llm' | 'rule'
  items: {
    name: string
    qty: number
    unit: string
    amount: number
    auto_match?: number | null
  }[]
  raw_text: string
}

export interface ReceiptConfirmReq {
  purchased_at: string
  vendor: string
  total: number
  ocr_source: string
  image_path: string | null
  raw_text: string | null
  fields_total: number
  fields_edited: number
  items: {
    name: string
    qty: number
    unit: string
    amount: number
    action: 'update' | 'new' | 'skip'
    ingredient_id: number | null
  }[]
}

/** GET /state */
export interface StateDto {
  store_id: number
  settings: {
    store_id: number
    name: string
    biz_type: string
    biz_sub?: string | null
    open_time: string
    close_time: string
    daily_goal: number | null
    tables: number | null
    off_weekdays: number[]
    notify: boolean
  }
  channels: { id: number; name: string; fee_rate: number; fixed_fee: number }[]
  ingredients: {
    id: number
    name: string
    unit: string
    buy_price: number
    buy_qty: number
    image_url: string | null
    history: { from: string; buy_price: number; buy_qty: number }[]
  }[]
  menus: {
    id: number
    name: string
    price: number
    image_url: string | null
    recipe: { ingredient_id: number; qty: number }[]
    history: { from: string; price: number; recipe: { ingredient_id: number; qty: number }[] }[]
  }[]
  /** 날짜 → 메뉴 id → 채널 id → 판매 개수 */
  sales: Record<string, Record<string, Record<string, number>>>
  adjustments: { date: string; discount: number; refund: number }[]
  off_days: { date: string; status: 'off' | 'open' }[]
  fixed_costs: { id: number; name: string; amount: number; paid_on: string }[]
  receipts: {
    id: number
    purchased_at: string
    vendor: string
    total: number
    count: number
    fields_total: number
    fields_edited: number
    ocr_source: string
    items?: { name: string; qty: number; unit: string; amount: number }[]
  }[]
}

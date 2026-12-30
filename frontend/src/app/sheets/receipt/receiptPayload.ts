import { serverId } from '../../api/sync'
import { createId } from '../../lib/format'
import type { ReceiptItem, ReceiptPlan } from '../../lib/receipt'
import type { ReceiptRecord, ReceiptSource } from '../../types'
import type { ReceiptConfirmReq } from '../../types/api'

export interface ReceiptMeta {
  date: string
  store: string
  total: number
  source: ReceiptSource
  /** 인식한 원문 */
  raw: string
  /** 서버에 저장된 사진 경로 */
  imagePath: string
}

const COMPARED_FIELDS = ['name', 'qty', 'unit', 'amount'] as const

/** 자동으로 채운 칸 중 사용자가 고친 칸 수. 직접 추가한 품목은 세지 않는다. */
function countEdits(items: ReceiptItem[]) {
  const recognized = items.filter((item) => item.original.name)
  const edited = recognized.flatMap((item) =>
    COMPARED_FIELDS.filter((field) => String(item[field]) !== String(item.original[field])),
  )
  return { fields: recognized.length * COMPARED_FIELDS.length, edited: edited.length }
}

export function toReceiptRecord(meta: ReceiptMeta, items: ReceiptItem[], plan: ReceiptPlan): ReceiptRecord {
  const applied = [...plan.updated.map(({ item }) => item), ...plan.added]
  return {
    id: createId(),
    date: meta.date,
    store: meta.store,
    total: meta.total || applied.reduce((sum, item) => sum + item.amount, 0),
    count: applied.length,
    ...countEdits(items),
    source: meta.source,
    savedAt: new Date().toISOString(),
    items: items.filter((item) => item.name).map(({ name, qty, unit, amount }) => ({ name, qty, unit, amount })),
  }
}

/** POST /receipts/confirm 요청 */
export function toConfirmRequest(
  record: ReceiptRecord,
  meta: ReceiptMeta,
  items: ReceiptItem[],
  plan: ReceiptPlan,
): ReceiptConfirmReq {
  const updated = new Set(plan.updated.map(({ item }) => item))
  const added = new Set(plan.added)
  const actionOf = (item: ReceiptItem) => {
    if (updated.has(item)) return 'update'
    return added.has(item) ? 'new' : 'skip'
  }
  return {
    purchased_at: record.date,
    vendor: record.store,
    total: record.total,
    ocr_source: record.source,
    image_path: meta.imagePath || null,
    raw_text: meta.raw || null,
    fields_total: record.fields,
    fields_edited: record.edited,
    items: items.map((item) => ({
      name: item.name,
      qty: item.qty,
      unit: item.unit,
      amount: item.amount,
      action: actionOf(item),
      ingredient_id: updated.has(item) ? (serverId('ing', item.match) ?? null) : null,
    })),
  }
}

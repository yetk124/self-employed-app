import type { ReceiptConfirmReq, ReceiptParseRes } from '../types/api'
import { api } from './client'

export function parseReceiptPhoto(file: Blob) {
  const form = new FormData()
  form.append('file', file, 'receipt.jpg')
  return api<ReceiptParseRes>('/receipts/parse', { method: 'POST', body: form })
}

export const parseReceiptText = (text: string) =>
  api<ReceiptParseRes>('/receipts/parse', { method: 'POST', body: { text } })

export const confirmReceipt = (body: ReceiptConfirmReq) => api('/receipts/confirm', { method: 'POST', body })

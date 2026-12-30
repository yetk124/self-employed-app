import { useRef, useState } from 'react'
import { track } from '@/shared/analytics'
import { toast } from '@/shared/toast'
import { hasServer } from '../../api/client'
import { confirmReceipt, parseReceiptPhoto, parseReceiptText } from '../../api/endpoints'
import { flush, isSynced, localId, pull } from '../../api/sync'
import Sheet from '../../components/Sheet'
import { todayKey } from '../../lib/date'
import { createId } from '../../lib/format'
import { resizeForUpload } from '../../lib/image'
import {
  matchIngredient,
  parseReceipt,
  planReceipt,
  SAMPLE_RECEIPT,
  toReceiptItems,
  type ParsedReceipt,
  type ReceiptItem,
  type ReceiptPlan,
} from '../../lib/receipt'
import { store } from '../../state/store'
import { useUi } from '../../state/ui'
import type { ReceiptSource } from '../../types'
import type { ReceiptParseRes } from '../../types/api'
import ConfirmStep, { type EditableField } from './ConfirmStep'
import PickStep from './PickStep'
import RecognizingStep from './RecognizingStep'
import ReviewStep from './ReviewStep'
import TextStep from './TextStep'
import { toConfirmRequest, toReceiptRecord, type ReceiptMeta } from './receiptPayload'

type Step = 'pick' | 'text' | 'loading' | 'confirm' | 'review'

const MAX_SAVED_RECEIPTS = 100
const TITLES: Partial<Record<Step, string>> = { confirm: '인식 결과 수정', review: '저장 전 확인' }

const toParsedReceipt = (response: ReceiptParseRes): ParsedReceipt => ({
  date: response.date,
  store: response.vendor,
  total: response.total,
  isRuleBased: response.structured_by === 'rule',
  items: response.items.map(({ auto_match: autoMatch, ...line }) => ({
    ...line,
    match: autoMatch != null ? localId('ing', autoMatch) : undefined,
  })),
})

const createEmptyItem = (): ReceiptItem => ({
  key: createId(),
  name: '',
  qty: 1,
  unit: '개',
  amount: 0,
  match: 'new',
  original: { name: '', qty: '', unit: '', amount: '' },
})

function editItem(item: ReceiptItem, field: EditableField, value: string): ReceiptItem {
  if (field === 'qty' || field === 'amount') return { ...item, [field]: Number(value) || 0 }
  const edited = { ...item, [field]: value }
  if (field === 'name' && item.match === 'new') edited.match = matchIngredient(store.get(), value)
  return edited
}

function describeError(error: unknown) {
  const isNetworkError = !(error instanceof Error && error.message) || /fetch|network/i.test(error.message)
  const reason = isNetworkError ? '인식 서버에 연결하지 못했어요.' : error.message
  return `${reason} 글자로 붙여넣거나 예시 영수증으로 확인 화면을 써 볼 수 있어요.`
}

function describeResult({ updated, added, affectedMenus, pastImpact }: ReceiptPlan) {
  const menus = affectedMenus.length ? `, 메뉴 ${affectedMenus.length}개 원가가 바뀌었어요.` : '.'
  const past = pastImpact ? ` 지난 ${pastImpact.days}일 장부도 다시 계산했어요.` : ''
  return `저장했어요. 식자재 ${updated.length + added.length}개 반영${menus}${past}`
}

/**
 * 영수증 인식: 촬영 또는 붙여넣기 → 인식 → 확인·수정 → 저장 전 확인 → 저장
 * 서버(VITE_API_BASE)가 없으면 붙여넣기와 예시 영수증만 쓸 수 있다.
 */
export default function ReceiptSheet() {
  const { close } = useUi()
  const [step, setStep] = useState<Step>('pick')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [text, setText] = useState('')
  const [image, setImage] = useState('')
  const [meta, setMeta] = useState<ReceiptMeta>(() => ({
    date: todayKey(),
    store: '',
    total: 0,
    source: 'text',
    raw: '',
    imagePath: '',
  }))
  const [isRuleBased, setIsRuleBased] = useState(false)
  const [items, setItems] = useState<ReceiptItem[]>([])
  const [plan, setPlan] = useState<ReceiptPlan | null>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

  const showLoading = (nextMessage: string) => {
    setMessage(nextMessage)
    setStep('loading')
  }

  const showParsed = (parsed: ParsedReceipt, source: ReceiptSource, raw: string, imagePath = '') => {
    const today = todayKey()
    setMeta({
      date: parsed.date && parsed.date <= today ? parsed.date : today,
      store: parsed.store || '',
      total: Number(parsed.total) || 0,
      source,
      raw,
      imagePath,
    })
    setItems(toReceiptItems(store.get(), parsed))
    setIsRuleBased(!!parsed.isRuleBased)
    setStep('confirm')
  }

  const showError = (cause: unknown) => {
    setError(describeError(cause))
    setStep('pick')
  }

  const recognizePhoto = async (file: File) => {
    setError('')
    showLoading('사진을 준비하는 중이에요')
    try {
      const { blob, url } = await resizeForUpload(file)
      setImage(url)
      setMessage('서버에서 영수증을 읽는 중이에요')
      const response = await parseReceiptPhoto(blob)
      showParsed(toParsedReceipt(response), 'server', response.raw_text, response.image_path)
    } catch (cause) {
      showError(cause)
    }
  }

  const recognizeText = async () => {
    if (!text.trim()) {
      toast('영수증 글자를 붙여넣으세요.')
      return
    }
    if (!hasServer) {
      showParsed(parseReceipt(text), 'text', text)
      return
    }
    showLoading('영수증 글자를 읽는 중이에요')
    try {
      showParsed(toParsedReceipt(await parseReceiptText(text)), 'text', text)
    } catch (cause) {
      showError(cause)
    }
  }

  const openTextStep = () => {
    setText('')
    setStep('text')
  }

  const trySample = () => {
    showParsed(parseReceipt(SAMPLE_RECEIPT), 'text', SAMPLE_RECEIPT)
    toast('예시 영수증이에요. 확인 화면을 써 보세요.')
  }

  const changeItem = (key: string, field: EditableField, value: string) => {
    // 고친 품목이 한 줄로 접혀도 보던 위치가 움직이지 않게 스크롤을 되돌린다
    const scrollTop = bodyRef.current?.scrollTop ?? 0
    setItems((current) => current.map((item) => (item.key === key ? editItem(item, field, value) : item)))
    requestAnimationFrame(() => {
      if (bodyRef.current) bodyRef.current.scrollTop = scrollTop
    })
  }

  const review = () => {
    const nextPlan = planReceipt(store.get(), items, meta.date)
    if (!nextPlan.updated.length && !nextPlan.added.length) {
      toast('반영할 품목이 없어요. 양과 금액을 확인하세요.')
      return
    }
    setPlan(nextPlan)
    setStep('review')
  }

  const save = async () => {
    if (!plan) return
    const record = toReceiptRecord(meta, items, plan)
    if (isSynced()) {
      showLoading('저장하는 중이에요')
      try {
        await flush()
        await confirmReceipt(toConfirmRequest(record, meta, items, plan))
        await pull()
      } catch (cause) {
        setStep('review')
        toast(cause instanceof Error ? cause.message : '서버에 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
        return
      }
    } else {
      store.update((draft) => {
        draft.ings = plan.ingredients
        draft.receipts = [record, ...draft.receipts].slice(0, MAX_SAVED_RECEIPTS)
      })
    }
    track('receipt_save', { items: record.count, edited: record.edited })
    close()
    toast(describeResult(plan))
  }

  const isDirty = step === 'confirm' || step === 'review' || (step === 'text' && !!text.trim())

  const foot =
    step === 'confirm' ? (
      <StepButtons back="다시 찍기" next="다음" onBack={() => setStep('pick')} onNext={review} />
    ) : (
      step === 'review' && (
        <StepButtons back="수정하기" next="네, 저장할게요" onBack={() => setStep('confirm')} onNext={save} />
      )
    )

  return (
    <Sheet title={TITLES[step] ?? '영수증 인식'} bodyRef={bodyRef} dirty={isDirty} foot={foot}>
      {step === 'pick' && (
        <PickStep error={error} onSelectFile={recognizePhoto} onPasteText={openTextStep} onTrySample={trySample} />
      )}
      {step === 'text' && (
        <TextStep text={text} onChange={setText} onCancel={() => setStep('pick')} onSubmit={recognizeText} />
      )}
      {step === 'loading' && <RecognizingStep key={image} image={image} message={message} />}
      {step === 'confirm' && (
        <ConfirmStep
          image={image}
          meta={meta}
          items={items}
          isRuleBased={isRuleBased}
          onChangeMeta={(changes) => setMeta({ ...meta, ...changes })}
          onChangeItem={changeItem}
          onRemoveItem={(key) => setItems(items.filter((item) => item.key !== key))}
          onAddItem={() => setItems([...items, createEmptyItem()])}
        />
      )}
      {step === 'review' && plan && <ReviewStep plan={plan} meta={meta} />}
    </Sheet>
  )
}

interface StepButtonsProps {
  back: string
  next: string
  onBack: () => void
  onNext: () => void
}

function StepButtons({ back, next, onBack, onNext }: StepButtonsProps) {
  return (
    <>
      <button className="btn" onClick={onBack}>
        {back}
      </button>
      <button className="btn primary" style={{ flex: 1 }} onClick={onNext}>
        {next}
      </button>
    </>
  )
}

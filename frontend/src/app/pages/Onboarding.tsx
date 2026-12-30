import { useState } from 'react'
import { useNavigate } from 'react-router'
import { track } from '@/shared/analytics'
import { toast } from '@/shared/toast'
import { importLocal, isSynced } from '../api/sync'
import Icon from '../components/Icon'
import { requestNotificationPermission } from '../lib/pwa'
import { store } from '../state/store'
import BizTypeStep from './onboarding/BizTypeStep'
import { createStore, type OnboardingForm } from './onboarding/createStore'
import HoursStep from './onboarding/HoursStep'
import NameStep from './onboarding/NameStep'

const STEPS = [1, 2, 3]
const LAST_STEP = STEPS.length

function createInitialForm(): OnboardingForm {
  const { onboarded, settings } = store.get()
  return {
    bizType: null,
    bizSub: '',
    name: onboarded ? settings.store : '',
    openTime: '11:00',
    closeTime: settings.close || '21:30',
    notify: true,
  }
}

/** 첫 설정: 업종 → 가게 이름 → 영업 시간·알림 */
export default function Onboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(createInitialForm)
  const [isSaving, setIsSaving] = useState(false)
  const change = (changes: Partial<OnboardingForm>) => setForm((current) => ({ ...current, ...changes }))

  const finish = async (notify: boolean) => {
    if (isSaving) return
    if (notify) void requestNotificationPermission()
    const next = createStore(store.get(), { ...form, notify })
    store.replace(next)
    track('onboard_done', { biz: form.bizType ?? 'skip' })

    if (next.user && !isSynced()) {
      setIsSaving(true)
      try {
        await importLocal()
      } catch {
        toast('서버에 가게를 만들지 못했어요. 이 기기에 먼저 저장하고, 다음에 열 때 다시 시도할게요.')
      } finally {
        setIsSaving(false)
      }
    }
    navigate('/')
    scrollTo(0, 0)
    toast('가게가 준비됐어요.')
  }

  const goNext = () => {
    if (step < LAST_STEP) setStep(step + 1)
    else void finish(form.notify)
  }

  const startBlank = () => {
    change({ bizType: 'blank' })
    setStep(2)
  }

  const needsBizType = step === 1 && !form.bizType

  const nextLabel = () => {
    if (needsBizType) return '업종을 골라 주세요'
    if (step < LAST_STEP) return '다음'
    return isSaving ? '가게 만드는 중…' : '시작하기'
  }

  return (
    <>
      <header className="top">
        {step > 1 ? (
          <button className="iconbtn" onClick={() => setStep(step - 1)} aria-label="이전">
            <Icon name="left" />
          </button>
        ) : (
          <span style={{ width: 40 }} />
        )}
        <span className="label num">
          {step} / {LAST_STEP}
        </span>
        {step > 1 ? (
          <button className="link" onClick={() => void finish(false)} style={{ paddingInline: 8 }}>
            건너뛰기
          </button>
        ) : (
          <span style={{ width: 40 }} />
        )}
      </header>
      <div className="ob">
        <div className="prog" aria-label={`${step}/${LAST_STEP}단계`}>
          {STEPS.map((number) => (
            <i key={number} className={number <= step ? 'on' : ''} />
          ))}
        </div>
        {step === 1 && <BizTypeStep form={form} onChange={change} onStartBlank={startBlank} />}
        {step === 2 && <NameStep form={form} onChange={change} onSubmit={goNext} />}
        {step === 3 && <HoursStep form={form} onChange={change} />}
        <div className="ob-foot">
          <button className="btn primary block" onClick={goNext} disabled={isSaving || needsBizType}>
            {nextLabel()}
          </button>
        </div>
      </div>
    </>
  )
}

import { useState } from 'react'
import { track } from '@/shared/analytics'
import { toast } from '@/shared/toast'
import { api, hasServer } from '../api/client'
import { disconnect, syncOn } from '../api/sync'
import { Auth, PROV } from '../auth/auth'
import { ArmButton, BizGrid, Toggle } from '../components/bits'
import Icon from '../components/Icon'
import { TPL } from '../data/templates'
import { autoGoal } from '../lib/calc'
import { WD } from '../lib/date'
import { makeSample } from '../lib/sample'
import { blank, seed } from '../lib/seed'
import { uid, won } from '../lib/format'
import { askNotify, install } from '../lib/pwa'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'
import type { BizKey, Settings as SettingsT } from '../types'

/** 설정 (시안 설정 E): 브라운 머리(계정·내 가게) → 영업 → 계산 기준 → 알림 → 업종 템플릿 → 데이터 */
export default function Settings() {
  const S = useStore()
  const { openAuth, go } = useUi()
  const s = S.settings,
    u = S.user
  const [notifyMsg, setNotifyMsg] = useState('')
  const [installMsg, setInstallMsg] = useState('아이폰은 Safari 공유 → 홈 화면에 추가')
  const [tplArm, setTplArm] = useState<BizKey | null>(null)
  const [tplOpen, setTplOpen] = useState(false)

  const set = <K extends keyof SettingsT>(k: K, v: SettingsT[K]) =>
    store.update((x) => {
      x.settings[k] = v
      if (k === 'close') x.settings.lastNotified = ''
    })

  const pickTpl = (k: BizKey) => {
    if (tplArm !== k) return setTplArm(k)
    setTplArm(null)
    const next = seed(k)
    next.user = S.user
    next.settings.store = S.settings.store || next.settings.store
    next.onboarded = S.onboarded
    store.replace(next)
    go('/manage')
    toast(`${TPL[k].label} 템플릿을 불러왔어요. 가격을 내 가게 기준으로 고쳐 주세요.`)
  }

  const logout = async () => {
    await Auth.signOut()
    // 서버에 저장된 계정이면 기기에서는 지워요 (다른 사람이 이 기기를 써도 안 보이게)
    const wasSynced = syncOn()
    disconnect()
    if (wasSynced) store.replace(blank())
    else
      store.update((x) => {
        x.user = null
      })
    go(wasSynced ? '/auth' : '/')
    toast('로그아웃했어요.')
  }

  return (
    <>
      <section className="rd-set-hd" aria-label="계정과 가게">
        <h1 className="rd-h1">설정</h1>
        {u ? (
          <div className="rd-me">
            <img src="/img/mascot-happy.webp" width="52" height="52" alt="" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="nm">{u.name || '사장'} 사장님</div>
              <div className="em">
                <span className={`rd-prov ${u.provider}`}>{PROV[u.provider] || ''}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</span>
              </div>
            </div>
            <ArmButton className="ghost" armed="한 번 더" onConfirm={logout}>
              로그아웃
            </ArmButton>
          </div>
        ) : (
          <button className="rd-me" onClick={() => openAuth()}>
            <img src="/img/mascot.webp" width="52" height="52" alt="" />
            <div style={{ flex: 1 }}>
              <div className="nm">로그인하고 기록 저장하기</div>
              <div className="em">카카오 · 구글 · 이메일</div>
            </div>
            <Icon name="r" width={20} height={20} style={{ color: '#cdbfb7' }} />
          </button>
        )}
        <div className="rd-store">
          <small>내 가게</small>
          <div className="rd-store-card">
            <img src={`/img/biz/${S.tpl}.webp`} width="44" height="44" alt="" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="k">지금 보는 가게</div>
              <input
                aria-label="가게 이름"
                name="set-store"
                autoComplete="off"
                value={s.store}
                placeholder="가게 이름"
                onChange={(e) => set('store', e.target.value)}
              />
              <div className="s">
                {TPL[S.tpl]?.label ?? '기타'} · 메뉴 {S.menus.length}
              </div>
            </div>
            <Icon name="text" width={18} height={18} style={{ color: '#cdbfb7', flex: 'none' }} />
          </div>
        </div>
      </section>

      <div className="rd-stack" style={{ marginTop: 16 }}>
        <section className="rd-grp">
          <h2>영업</h2>
          <div className="rd-srow">
            <span>문 여는 시간</span>
            <input
              className="num"
              type="time"
              name="set-open"
              value={s.open || '11:00'}
              onChange={(e) => set('open', e.target.value)}
              aria-label="영업 시작 시각"
            />
          </div>
          <div className="rd-srow">
            <span>문 닫는 시간</span>
            <input
              className="num"
              type="time"
              name="set-close"
              value={s.close}
              onChange={(e) => set('close', e.target.value)}
              aria-label="영업 종료 시각"
            />
          </div>
          <div className="rd-srow" style={{ borderBottom: 0, minHeight: 44 }}>
            <span>
              정기 휴무
              <small>임시 휴무는 장부 달력에서 날짜를 눌러 표시해요</small>
            </span>
          </div>
          <div className="rd-wds">
            {[1, 2, 3, 4, 5, 6, 0].map((w) => (
              <button
                key={w}
                aria-pressed={s.offDays.includes(w)}
                onClick={() =>
                  store.update((x) => {
                    const arr = x.settings.offDays,
                      i = arr.indexOf(w)
                    if (i >= 0) arr.splice(i, 1)
                    else arr.push(w)
                    arr.sort()
                  })
                }
              >
                {WD[w]}
              </button>
            ))}
          </div>
        </section>

        <section className="rd-grp">
          <h2>계산 기준</h2>
          <div className="rd-srow">
            <span>
              하루 목표 매출
              <small>비우면 4주 평균 {won(autoGoal(S))}</small>
            </span>
            <input
              className="num"
              type="number"
              min="0"
              step="10000"
              inputMode="numeric"
              name="set-goal"
              autoComplete="off"
              aria-label="하루 목표 매출 (원)"
              value={+(s.goal ?? 0) > 0 ? s.goal : ''}
              placeholder="자동"
              onChange={(e) => set('goal', e.target.value)}
            />
            <span className="unit">원</span>
          </div>
          <div className="rd-srow">
            <span>
              테이블 수<small>회전율·테이블당 고정비 계산에 써요</small>
            </span>
            <input
              className="num"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              name="set-tables"
              autoComplete="off"
              aria-label="테이블 수"
              style={{ width: 72 }}
              value={S.settings.tables || ''}
              placeholder="0"
              onChange={(e) =>
                store.update((x) => {
                  x.settings.tables = Math.max(0, Math.floor(+e.target.value || 0)) || ''
                })
              }
            />
            <span className="unit">개</span>
          </div>
          <div className="rd-srow" style={{ borderBottom: 0, minHeight: 44 }}>
            <span>
              판매 채널
              <small>카드 수수료율과 포장 용기 값을 내 가게 기준으로 바꿔 주세요</small>
            </span>
            <button
              className="rd-aside"
              style={{ color: 'var(--rd-coral-t)', fontWeight: 700 }}
              onClick={() =>
                store.update((x) => {
                  x.channels.push({ id: uid(), name: '새 채널', fee: 0, fixed: 0 })
                })
              }
            >
              + 추가
            </button>
          </div>
          <div className="rd-chan h">
            <span>채널</span>
            <span>수수료 %</span>
            <span>개당 비용</span>
            <span />
          </div>
          {S.channels.map((c, i) => {
            const setCh = (k: 'name' | 'fee' | 'fixed', v: string) =>
              store.update((x) => {
                const ch = x.channels[i]
                if (k === 'name') ch.name = v
                else ch[k] = Math.max(0, +v || 0)
              })
            return (
              <div className="rd-chan" key={c.id}>
                <input
                  autoComplete="off"
                  name={`ch-n-${c.id}`}
                  value={c.name}
                  onChange={(e) => setCh('name', e.target.value)}
                  aria-label="채널 이름"
                />
                <input
                  autoComplete="off"
                  name={`ch-f-${c.id}`}
                  className="num"
                  type="number"
                  step="0.1"
                  min="0"
                  value={c.fee}
                  onChange={(e) => setCh('fee', e.target.value)}
                  aria-label="수수료 %"
                />
                <input
                  autoComplete="off"
                  name={`ch-x-${c.id}`}
                  className="num"
                  type="number"
                  step="10"
                  min="0"
                  value={c.fixed || 0}
                  onChange={(e) => setCh('fixed', e.target.value)}
                  aria-label="개당 추가비용(원)"
                />
                <button
                  aria-label="채널 삭제"
                  disabled={S.channels.length < 2}
                  onClick={() =>
                    store.update((x) => {
                      x.channels.splice(i, 1)
                    })
                  }
                >
                  <Icon name="x" width={18} height={18} />
                </button>
              </div>
            )
          })}
          <div style={{ height: 8 }} />
        </section>

        <section className="rd-grp">
          <h2>알림</h2>
          <div className="rd-srow">
            <span>
              마감 정리 알림
              <small>{notifyMsg || `영업 종료 ${s.close}에 판매 입력을 알려 드려요`}</small>
            </span>
            <Toggle
              on={s.notify}
              label="정리 알림"
              onClick={async () => {
                const on = !s.notify
                set('notify', on)
                if (!on) return setNotifyMsg('')
                const p = await askNotify()
                setNotifyMsg(
                  p === 'granted' ? `매일 ${s.close}에 알려드려요.` : '휴대폰 알림이 꺼져 있어 앱 안에서만 알려드려요.',
                )
              }}
            />
          </div>
        </section>

        <section className="rd-grp">
          <h2>데이터</h2>
          <button className="rd-srow act" onClick={() => setTplOpen(!tplOpen)} aria-expanded={tplOpen}>
            <span>
              업종 템플릿 다시 불러오기
              <small>지금 메뉴·식자재·판매 기록이 모두 바뀌어요</small>
            </span>
            <Icon name="chev" style={{ transform: tplOpen ? 'rotate(90deg)' : undefined }} />
          </button>
          {tplOpen && (
            <div style={{ padding: '8px 0 12px' }}>
              <BizGrid cur={tplArm || S.tpl} onPick={pickTpl} compact />
              {tplArm && (
                <p className="rd-foot" style={{ fontSize: 13 }}>
                  <b>{TPL[tplArm].label}</b>(으)로 바꾸면 지금 기록이 사라져요.{' '}
                  <button style={{ color: 'var(--rd-coral-t)', fontWeight: 700 }} onClick={() => pickTpl(tplArm)}>
                    바꾸기
                  </button>
                </p>
              )}
            </div>
          )}
          {!syncOn() && (
            <ArmButton
              className="rd-srow act"
              armed="한 번 더 누르면 지금 기록이 예시로 바뀌어요"
              onConfirm={() => {
                store.replace(makeSample(store.get()))
                go('/')
                toast('예시 데이터를 넣었어요. 판매 기록 비우기나 템플릿 다시 불러오기로 지울 수 있어요.')
              }}
            >
              <span>
                예시 데이터 넣기 (테스트용)
                <small>한식 메뉴·두 달 판매·고정비·영수증으로 화면을 채워요</small>
              </span>
            </ArmButton>
          )}
          <button className="rd-srow act" onClick={async () => setInstallMsg(await install())}>
            <span>
              홈 화면에 설치
              <small>{installMsg}</small>
            </span>
            <Icon name="chev" />
          </button>
          <ArmButton
            className="rd-srow act danger"
            armed="한 번 더 누르면 비워요"
            onConfirm={() => {
              store.update((x) => {
                x.sales = {}
                x.adj = {}
              })
              toast('판매 기록을 비웠어요.')
            }}
          >
            <span>판매 기록 비우기</span>
          </ArmButton>
          {u && (
            <ArmButton
              className="rd-srow act mute"
              armed="한 번 더 누르면 모든 기록이 삭제돼요"
              onConfirm={async () => {
                if (hasServer && syncOn())
                  try {
                    await api('/me', { method: 'DELETE' })
                  } catch {
                    return toast('서버에서 기록을 지우지 못했어요. 잠시 후 다시 시도해 주세요.')
                  }
                await Auth.signOut()
                track('withdraw')
                disconnect()
                store.replace(blank())
                go('/auth')
                toast('탈퇴했어요. 그동안 이용해 주셔서 고마워요.')
              }}
            >
              <span>회원 탈퇴</span>
            </ArmButton>
          )}
        </section>

        <div className="rd-ver">
          <img src="/img/mascot.webp" width="44" height="56" alt="" />
          <span translate="no">domain</span>
        </div>
      </div>
    </>
  )
}

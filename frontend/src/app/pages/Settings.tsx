import { useEffect, useRef, useState, type ReactNode } from 'react'
import { track } from '@/shared/analytics'
import { toast } from '@/shared/toast'
import { api, hasServer } from '../api/client'
import { disconnect, syncOn } from '../api/sync'
import { Auth, PROV } from '../auth/auth'
import { ArmButton, BizGrid, Toggle } from '../components/bits'
import Icon from '../components/Icon'
import MoneyInput from '../components/MoneyInput'
import { RdSheet } from '../components/rd'
import { TPL } from '../data/templates'
import { autoGoal } from '../lib/calc'
import { WD } from '../lib/date'
import { uid, won } from '../lib/format'
import { prefs, usePrefs } from '../lib/prefs'
import { askNotify, install } from '../lib/pwa'
import { makeSample } from '../lib/sample'
import { blank, seed } from '../lib/seed'
import { addStore, clearStores, listStores, switchStore, type StoreEntry } from '../lib/stores'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'
import type { BizKey, Settings as SettingsT } from '../types'

type SheetK = 'hours' | 'off' | 'goal' | 'warn' | 'ch' | 'tables' | 'tpl' | 'add' | 'sample'

/** 줄 하나: 이름 + 값 + > (누르면 아래에서 수정 창) */
function Row({
  label,
  sub,
  value,
  onClick,
  tone,
}: {
  label: string
  sub?: string
  value?: ReactNode
  onClick: () => void
  tone?: 'danger' | 'mute'
}) {
  return (
    <button className={'rd-srow act' + (tone ? ' ' + tone : '')} onClick={onClick}>
      <span>
        {label}
        {sub && <small>{sub}</small>}
      </span>
      {value != null && <span className="rd-sval num">{value}</span>}
      <Icon name="chev" />
    </button>
  )
}

/** 설정 (시안 설정 E): 브라운 머리(계정·내 가게) → 영업 → 계산 기준 → 알림 → 데이터. 줄을 누르면 아래에서 수정 창이 올라와요. */
export default function Settings() {
  const S = useStore()
  const P = usePrefs()
  const { openAuth, go, open } = useUi()
  const s = S.settings,
    u = S.user
  const [sheet, setSheet] = useState<SheetK | null>(null)
  const [installMsg, setInstallMsg] = useState('')
  const [tplPick, setTplPick] = useState<BizKey | null>(null)
  const [stores, setStores] = useState<StoreEntry[]>([])
  const [newName, setNewName] = useState('')
  const [newTpl, setNewTpl] = useState<BizKey>('hansik')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState('')
  const rowRef = useRef<HTMLDivElement>(null)
  const synced = syncOn()
  const close = () => setSheet(null)
  const openNum = (k: SheetK, v: string) => {
    setDraft(v)
    setSheet(k)
  }

  useEffect(() => {
    let live = true
    listStores()
      .then((x) => {
        if (!live) return
        setStores(x)
        rowRef.current?.scrollTo({ left: 0 })
      })
      .catch(() => live && setStores([]))
    return () => {
      live = false
    }
  }, [synced, s.store, S.tpl])

  const set = <K extends keyof SettingsT>(k: K, v: SettingsT[K]) =>
    store.update((x) => {
      x.settings[k] = v
      if (k === 'close') x.settings.lastNotified = ''
    })

  const doSwitch = async (x: StoreEntry) => {
    setBusy(true)
    try {
      await switchStore(x)
      setStores(await listStores())
      toast(`${x.name}(으)로 바꿨어요.`)
    } catch {
      toast('가게를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }
  const doAdd = async () => {
    setBusy(true)
    try {
      await addStore(newName, newTpl)
      close()
      setNewName('')
      setStores(await listStores())
      toast('새 가게를 만들었어요. 가격을 내 가게 기준으로 고쳐 주세요.')
      go('/manage')
    } catch {
      toast('가게를 만들지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }
  const applyTpl = (k: BizKey) => {
    const next = seed(k)
    next.user = S.user
    next.settings.store = S.settings.store || next.settings.store
    next.onboarded = S.onboarded
    store.replace(next)
    setTplPick(null)
    close()
    go('/manage')
    toast(`${TPL[k].label} 템플릿을 불러왔어요. 가격을 내 가게 기준으로 고쳐 주세요.`)
  }
  const logout = async () => {
    await Auth.signOut()
    // 서버에 저장된 계정이면 기기에서는 지워요 (다른 사람이 이 기기를 써도 안 보이게)
    const wasSynced = syncOn()
    disconnect()
    if (wasSynced) {
      clearStores()
      store.replace(blank())
    } else
      store.update((x) => {
        x.user = null
      })
    go(wasSynced ? '/auth' : '/')
    toast('로그아웃했어요.')
  }
  const toggleNotify = async () => {
    const on = !s.notify
    set('notify', on)
    if (!on) return
    const p = await askNotify()
    toast(p === 'granted' ? `매일 ${s.close}에 알려드려요.` : '휴대폰 알림이 꺼져 있어 앱 안에서만 알려드려요.')
  }

  const offTxt = s.offDays.length
    ? [1, 2, 3, 4, 5, 6, 0]
        .filter((w) => s.offDays.includes(w))
        .map((w) => WD[w] + '요일')
        .join(', ')
    : '없음'
  const goalV = +(s.goal ?? 0) > 0 ? won(+s.goal!) : `자동 ${won(autoGoal(S))}`
  const ok = (
    <button className="rd-cta" onClick={close}>
      확인
    </button>
  )

  return (
    <>
      <section className="rd-set-hd" aria-label="계정과 가게">
        <header className="rd-top">
          <h1 className="rd-h1">설정</h1>
        </header>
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
            <Icon name="r" width={20} height={20} style={{ color: 'var(--rd-faint)' }} />
          </button>
        )}
        <div className="rd-store">
          <small>내 가게</small>
          <div className="rd-stores" ref={rowRef}>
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
            </div>
            {stores
              .filter((x) => !x.cur)
              .map((x) => (
                <button key={x.key} className="rd-store-card other" disabled={busy} onClick={() => void doSwitch(x)}>
                  <img src={`/img/biz/${x.tpl}.webp`} width="44" height="44" alt="" />
                  <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                    <div className="k">눌러서 바꾸기</div>
                    <div className="nm">{x.name}</div>
                    <div className="s">{TPL[x.tpl]?.label ?? '기타'}</div>
                  </div>
                </button>
              ))}
            <button className="rd-store-add" onClick={() => setSheet('add')}>
              <Icon name="plus" width={20} height={20} />
              가게 추가
            </button>
          </div>
        </div>
      </section>

      <div className="rd-stack" style={{ marginTop: 8 }}>
        <section className="rd-grp">
          <h2>영업</h2>
          <Row label="영업 시간" value={`${s.open || '11:00'} – ${s.close}`} onClick={() => setSheet('hours')} />
          <Row label="정기 휴무" value={offTxt} onClick={() => setSheet('off')} />
          <Row label="임시 휴무" value="장부 달력에서" onClick={() => go('/ledger')} />
        </section>

        <section className="rd-grp">
          <h2>계산 기준</h2>
          <Row
            label="하루 목표 매출"
            value={goalV}
            onClick={() => openNum('goal', +(s.goal ?? 0) > 0 ? String(s.goal) : '')}
          />
          <Row label="원가율 경고 기준" value={`${P.costWarn}%`} onClick={() => openNum('warn', String(P.costWarn))} />
          <Row label="판매 채널" value={S.channels.map((c) => c.name).join(' · ')} onClick={() => setSheet('ch')} />
          <Row
            label="테이블 수"
            value={s.tables ? `${s.tables}개` : '미입력'}
            onClick={() => openNum('tables', s.tables ? String(s.tables) : '')}
          />
        </section>

        <section className="rd-grp">
          <h2>알림</h2>
          <div className="rd-srow">
            <span>
              마감 정리 알림
              <small>영업 종료 {s.close}에 판매 입력 알림</small>
            </span>
            <Toggle on={s.notify} label="마감 정리 알림" onClick={() => void toggleNotify()} />
          </div>
          <div className="rd-srow">
            <span>
              원가율 경고 알림
              <small>원가율이 {P.costWarn}%를 넘은 메뉴를 알림에 띄워요</small>
            </span>
            <Toggle on={P.warnAlert} label="원가율 경고 알림" onClick={() => prefs.set({ warnAlert: !P.warnAlert })} />
          </div>
        </section>

        <section className="rd-grp">
          <h2>데이터</h2>
          <Row label="업종 템플릿 다시 불러오기" onClick={() => setSheet('tpl')} />
          <Row
            label="홈 화면에 설치"
            sub={installMsg || undefined}
            onClick={async () => setInstallMsg(await install())}
          />
          {!synced && <Row label="예시 데이터 넣기 (테스트용)" onClick={() => setSheet('sample')} />}
          <ArmButton
            className="rd-srow act danger"
            armed={
              <span>
                정말 지울까요?
                <small>한 번 더 누르면 매출·지출 기록이 모두 지워져요</small>
              </span>
            }
            onConfirm={() => {
              store.update((x) => {
                x.sales = {}
                x.adj = {}
              })
              toast('판매 기록을 비웠어요.')
            }}
          >
            <span>
              판매 기록 모두 지우기
              <small>메뉴·식자재·고정비는 그대로 남아요</small>
            </span>
          </ArmButton>
          {u && (
            <ArmButton
              className="rd-srow act mute"
              armed={
                <span className="warn">
                  정말 탈퇴할까요?
                  <small>한 번 더 누르면 계정과 모든 기록이 지워지고 되돌릴 수 없어요</small>
                </span>
              }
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
                clearStores()
                store.replace(blank())
                go('/auth')
                toast('탈퇴했어요. 그동안 이용해 주셔서 고마워요.')
              }}
            >
              <span>
                회원 탈퇴
                <small>계정과 모든 가게 기록이 삭제돼요</small>
              </span>
            </ArmButton>
          )}
        </section>

        <div className="rd-ver">
          <img src="/img/mascot.webp" width="44" height="56" alt="" />
          <span>
            <span translate="no">domain</span> v1.0 ·{' '}
            <button onClick={() => open({ kind: 'doc', doc: 'terms' })}>이용약관</button> ·{' '}
            <button onClick={() => open({ kind: 'doc', doc: 'privacy' })}>개인정보처리방침</button>
          </span>
        </div>
      </div>

      {sheet === 'hours' && (
        <RdSheet title="영업 시간" onClose={close} foot={ok}>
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
            <span>
              문 닫는 시간<small>이 시각에 마감 정리 알림을 보내요</small>
            </span>
            <input
              className="num"
              type="time"
              name="set-close"
              value={s.close}
              onChange={(e) => set('close', e.target.value)}
              aria-label="영업 종료 시각"
            />
          </div>
        </RdSheet>
      )}

      {sheet === 'off' && (
        <RdSheet title="정기 휴무" onClose={close} foot={ok}>
          <p className="rd-foot" style={{ margin: '0 0 14px' }}>
            매주 쉬는 요일을 골라 주세요. 휴무일은 알림을 보내지 않고, 평균·예상 매출 계산에서 빠져요.
          </p>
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
        </RdSheet>
      )}

      {(sheet === 'goal' || sheet === 'warn' || sheet === 'tables') && (
        <RdSheet
          title={sheet === 'goal' ? '하루 목표 매출' : sheet === 'warn' ? '원가율 경고 기준' : '테이블 수'}
          onClose={close}
          foot={
            <button
              className="rd-cta"
              onClick={() => {
                const v = Math.max(0, Math.floor(+draft || 0))
                if (sheet === 'goal') set('goal', v ? String(v) : '')
                else if (sheet === 'warn') prefs.set({ costWarn: Math.min(90, Math.max(10, v || 40)) })
                else
                  store.update((x) => {
                    x.settings.tables = v || ''
                  })
                close()
              }}
            >
              저장
            </button>
          }
        >
          <div className="rd-bigin">
            <MoneyInput
              name="set-num"
              className=""
              value={draft}
              unit={sheet === 'goal' ? '원' : sheet === 'warn' ? '%' : '개'}
              placeholder={sheet === 'goal' ? autoGoal(S).toLocaleString('ko-KR') : sheet === 'warn' ? '40' : '0'}
              onChange={setDraft}
              aria-label="값"
            />
          </div>
          <p className="rd-foot">
            {sheet === 'goal'
              ? `장부의 목표 달성 표시와 홈 진행 막대가 이 금액 기준이에요. 비우면 최근 4주 평균(${won(autoGoal(S))})으로 정해요.`
              : sheet === 'warn'
                ? '메뉴 원가율이 이 값을 넘으면 관리 화면과 알림에서 알려 드려요. 보통 30~40%를 써요.'
                : '테이블 회전율과 테이블당 고정비 계산에 써요.'}
          </p>
        </RdSheet>
      )}

      {sheet === 'ch' && (
        <RdSheet title="판매 채널" onClose={close} foot={ok}>
          <p className="rd-foot" style={{ margin: '0 0 14px' }}>
            카드 수수료율과 포장 용기 값을 내 가게 기준으로 바꿔 주세요.
          </p>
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
          <button
            className="rd-dash"
            style={{ width: '100%', marginTop: 10 }}
            onClick={() =>
              store.update((x) => {
                x.channels.push({ id: uid(), name: '새 채널', fee: 0, fixed: 0 })
              })
            }
          >
            <Icon name="plus" width={18} height={18} />
            채널 추가
          </button>
        </RdSheet>
      )}

      {sheet === 'tpl' && (
        <RdSheet
          title="업종 템플릿 다시 불러오기"
          onClose={() => {
            setTplPick(null)
            close()
          }}
          foot={
            tplPick ? (
              <ArmButton
                key={tplPick}
                className="rd-cta"
                armed="한 번 더 누르면 지금 기록이 지워져요"
                onConfirm={() => applyTpl(tplPick)}
              >
                {TPL[tplPick].label} 템플릿으로 바꾸기
              </ArmButton>
            ) : (
              <button className="rd-cta" disabled>
                업종을 골라 주세요
              </button>
            )
          }
        >
          <p className="rd-foot" style={{ margin: '0 0 14px', color: 'var(--rd-coral-t)' }}>
            지금 메뉴·식자재·판매 기록이 모두 사라지고 샘플로 바뀌어요.
          </p>
          <BizGrid cur={tplPick || ''} onPick={setTplPick} compact />
        </RdSheet>
      )}

      {sheet === 'sample' && (
        <RdSheet
          title="예시 데이터 넣기"
          onClose={close}
          foot={
            <button
              className="rd-cta"
              onClick={() => {
                store.replace(makeSample(store.get()))
                close()
                go('/')
                toast('예시 데이터를 넣었어요.')
              }}
            >
              예시 데이터로 바꾸기
            </button>
          }
        >
          <p className="rd-foot" style={{ margin: 0, fontSize: 13.5 }}>
            화면 확인용이에요. 한식 메뉴 4개, 최근 두 달 판매, 고정비, 영수증으로 채워요. 지금 기록은 사라지고, 판매
            기록 비우기나 템플릿 다시 불러오기로 지울 수 있어요.
          </p>
        </RdSheet>
      )}

      {sheet === 'add' && (
        <RdSheet
          title="가게 추가"
          onClose={close}
          foot={
            <button className="rd-cta" disabled={busy || !newName.trim()} onClick={() => void doAdd()}>
              {busy ? '만드는 중…' : newName.trim() ? '가게 만들기' : '가게 이름을 넣어 주세요'}
            </button>
          }
        >
          <div className="rd-srow">
            <span>가게 이름</span>
            <input
              style={{ width: 180, textAlign: 'left' }}
              name="new-store"
              autoComplete="off"
              value={newName}
              placeholder="예) 2호점"
              onChange={(e) => setNewName(e.target.value)}
              aria-label="새 가게 이름"
            />
          </div>
          <p className="rd-foot" style={{ margin: '10px 0' }}>
            업종을 고르면 메뉴·식자재 샘플로 시작해요. 지금 가게 기록은 그대로 남고, 설정 맨 위에서 언제든 바꿀 수
            있어요.
          </p>
          <BizGrid cur={newTpl} onPick={setNewTpl} compact />
        </RdSheet>
      )}
    </>
  )
}

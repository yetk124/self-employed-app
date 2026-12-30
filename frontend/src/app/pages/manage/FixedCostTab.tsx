import { toast } from '@/shared/toast'
import Icon, { type IconName } from '../../components/Icon'
import MonthNav from '../../components/MonthNav'
import { breakEven, countOpenDays } from '../../lib/calc'
import { dateKey, daysInMonth, monthAndDay } from '../../lib/date'
import { createId, formatManwon, formatWon } from '../../lib/format'
import { store, useStore } from '../../state/store'
import { useUi } from '../../state/ui'
import { useMonth } from '../../state/useMonth'
import type { FixedCost } from '../../types'

const BAR_COLORS = ['#ec5a5f', '#f6b8b5', '#fbdad8', '#fde9e7', '#fef3f2']
const barColor = (index: number) => BAR_COLORS[Math.min(index, BAR_COLORS.length - 1)]

const ICON_RULES: [pattern: RegExp, icon: IconName][] = [
  [/월세|임대|관리비/, 'home'],
  [/전기|가스|수도/, 'bolt'],
  [/알바|인건|급여|직원/, 'person'],
]
const iconFor = (name: string) => ICON_RULES.find(([pattern]) => pattern.test(name))?.[1] ?? 'bill'

const titleStyle = { fontFamily: 'var(--display)', fontWeight: 700, fontSize: 16 }

function costsInMonth(costs: FixedCost[], year: number, month: number) {
  const prefix = dateKey(year, month, 1).slice(0, 7)
  return costs.filter((cost) => cost.date.startsWith(prefix))
}

export default function FixedCostTab() {
  const state = useStore()
  const month = useMonth()
  const costs = costsInMonth(state.fixed, month.year, month.month).sort((a, b) => b.amount - a.amount)
  const total = costs.reduce((sum, cost) => sum + cost.amount, 0)

  return (
    <>
      <TotalCard month={month} costs={costs} total={total} />
      {costs.length ? <CostList costs={costs} total={total} /> : <EmptyCard month={month} />}
      {month.isCurrent && <BreakEvenLink />}
      <p className="rd-foot" style={{ margin: '0 6px' }}>
        낸 날짜 기준으로 장부에 들어가요. 매달 반복되는 돈만 넣어 주세요. 테이블 수는 설정에서 바꿔요.
      </p>
    </>
  )
}

interface CostsProps {
  costs: FixedCost[]
  total: number
}

function TotalCard({ month, costs, total }: CostsProps & { month: ReturnType<typeof useMonth> }) {
  const state = useStore()
  const openDays = countOpenDays(state, month.year, month.month).total
  const perDay = openDays ? total / openDays : 0

  return (
    <section className="rd-card" aria-label={`${month.monthLabel} 고정비`}>
      <MonthNav month={month} style={{ justifyContent: 'space-between' }} />
      <div style={{ textAlign: 'center', marginTop: 10 }}>
        <div className="rd-sub">{month.isCurrent ? '이번 달' : month.monthLabel} 고정비</div>
        <div className="rd-big num" style={{ fontSize: 34, marginTop: 2 }}>
          {formatWon(total)}
        </div>
        {total > 0 && (
          <div className="rd-sub" style={{ color: 'var(--rd-ink2)', marginTop: 4 }}>
            영업일 기준 하루 약 <b className="num">{formatWon(Math.round(perDay / 100) * 100)}</b>
          </div>
        )}
      </div>
      {total > 0 && (
        <>
          <div className="rd-fbar" aria-hidden="true">
            {costs.map((cost, index) => (
              <i
                key={cost.id}
                style={{ width: `${((cost.amount / total) * 100).toFixed(1)}%`, background: barColor(index) }}
              />
            ))}
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '6px 14px',
              justifyContent: 'center',
              fontSize: 12,
              color: 'var(--rd-mut)',
              marginTop: 10,
            }}
          >
            {costs.slice(0, BAR_COLORS.length).map((cost, index) => (
              <span key={cost.id} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <i className="rd-sw" style={{ width: 10, height: 10, background: barColor(index) }} />
                {cost.name}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function CostList({ costs, total }: CostsProps) {
  const { open } = useUi()
  return (
    <section className="rd-card tight">
      <div className="rd-list">
        {costs.map((cost) => (
          <button key={cost.id} className="rd-row" onClick={() => open({ kind: 'fixedCost', id: cost.id })}>
            <span className="rd-ico coral">
              <Icon name={iconFor(cost.name)} />
            </span>
            <span className="grow">
              <span className="t" style={titleStyle}>
                {cost.name}
              </span>
              <span className="s num">
                {monthAndDay(cost.date).month}월 {monthAndDay(cost.date).day}일 냄
              </span>
            </span>
            <span style={{ textAlign: 'right' }}>
              <b className="num" style={{ display: 'block', ...titleStyle, color: 'var(--rd-ink)' }}>
                {formatWon(cost.amount)}
              </b>
              <span className="rd-aside num">{total ? Math.round((cost.amount / total) * 100) : 0}%</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

function EmptyCard({ month }: { month: ReturnType<typeof useMonth> }) {
  const state = useStore()
  const { open } = useUi()
  const previousCosts = costsInMonth(state.fixed, month.previous.year, month.previous.month)
  const addCost = () => open({ kind: 'fixedCost' })

  const copyPreviousCosts = () => {
    const lastDay = daysInMonth(month.year, month.month)
    store.update((draft) => {
      for (const cost of previousCosts) {
        const day = Math.min(monthAndDay(cost.date).day, lastDay)
        draft.fixed.push({ ...cost, id: createId(), date: dateKey(month.year, month.month, day) })
      }
    })
    toast(`지난달 고정비 ${previousCosts.length}개를 가져왔어요. 금액이 다르면 눌러서 고쳐 주세요.`)
  }

  return (
    <div className="rd-card">
      <img
        src="/icons/3d/wallet.png"
        alt=""
        width="96"
        height="96"
        style={{ display: 'block', margin: '0 auto 8px' }}
      />
      <p className="rd-empty" style={{ padding: '4px 0 12px' }}>
        {month.monthLabel}에 등록한 고정비가 없어요.
        <br />
        월세, 관리비, 전기세처럼 매달 나가는 돈을 넣어 보세요.
      </p>
      {previousCosts.length > 0 ? (
        <>
          <button className="rd-cta" onClick={copyPreviousCosts}>
            지난달 {previousCosts.length}개 그대로 가져오기
          </button>
          <button className="rd-plain" onClick={addCost}>
            직접 추가할게요
          </button>
        </>
      ) : (
        <button className="rd-cta" onClick={addCost}>
          <Icon name="plus" />
          고정비 추가
        </button>
      )}
    </div>
  )
}

function BreakEvenLink() {
  const { target } = breakEven(useStore())
  const { go } = useUi()
  if (!target) return null
  return (
    <button className="rd-tip" style={{ width: '100%', textAlign: 'left' }} onClick={() => go('/metrics#mx-bep')}>
      <img src="/img/mascot-happy.webp" width="46" height="58" alt="" style={{ width: 46 }} />
      <span style={{ flex: 1 }}>
        <span style={{ display: 'block', fontSize: 13, color: 'var(--rd-ink2)' }}>이 고정비로 계산한 손익분기점</span>
        <span className="num" style={{ display: 'block', ...titleStyle, fontSize: 20, color: 'var(--rd-ink)' }}>
          한 달 매출 {formatManwon(target)}만원
        </span>
      </span>
      <Icon name="chevron" width={20} height={20} style={{ color: 'var(--rd-faint)' }} />
    </button>
  )
}

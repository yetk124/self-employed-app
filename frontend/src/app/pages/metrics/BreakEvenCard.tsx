import { breakEven, dayStats, periodRange } from '../../lib/calc'
import { now } from '../../lib/date'
import { formatManwon, formatWon } from '../../lib/format'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'
import type { AppState } from '../../types'

const WIDTH = 318
const HEIGHT = 150
/** 기준선이 아래쪽에 있어도 선이 잘리지 않도록 더한 여백 */
const VIEW_HEIGHT = HEIGHT + 2

/** 이번 달 1일부터 오늘까지의 누적 매출 */
function cumulativeRevenue(state: AppState) {
  let total = 0
  return periodRange('month').dates.map((date) => (total += dayStats(state, date).revenue))
}

export default function BreakEvenCard() {
  const state = useStore()
  const { open } = useUi()
  const { target, fixedCost } = breakEven(state)

  return (
    <section className="rd-card" aria-labelledby="mx-bep" id="mx-bep-sec">
      <div className="rd-ch">
        <h2 className="rd-h2" id="mx-bep">
          손익분기점
        </h2>
        {target && <span className="rd-mid num">{formatManwon(target)}만원</span>}
      </div>
      {target ? (
        <BreakEvenProgress target={target} />
      ) : (
        <>
          <p className="rd-foot" style={{ fontSize: 13.5 }}>
            {fixedCost
              ? '최근 30일 판매로는 계산할 수 없어요.'
              : '고정비를 넣으면 이번 달에 얼마를 팔아야 본전인지 알려 드려요.'}
          </p>
          {!fixedCost && (
            <button className="rd-darkbtn" style={{ marginTop: 10 }} onClick={() => open({ kind: 'fixedCost' })}>
              고정비 입력
            </button>
          )}
        </>
      )}
    </section>
  )
}

function BreakEvenProgress({ target }: { target: number }) {
  const state = useStore()
  const { fixedCost, isFixedEstimated, contributionRate, progress } = breakEven(state)
  const revenues = cumulativeRevenue(state)
  const reachedIndex = revenues.findIndex((revenue) => revenue >= target)
  const remaining = target - revenues[revenues.length - 1]
  const today = now()
  const month = today.getMonth() + 1

  return (
    <>
      <div style={{ fontSize: 13.5, color: 'var(--rd-ink2)', marginTop: 6 }}>
        이번 달{' '}
        <b className="num" style={{ color: 'var(--rd-ink)' }}>
          {Math.round(progress * 100)}% 달성
        </b>
        {reachedIndex >= 0
          ? ` · ${month}월 ${reachedIndex + 1}일에 넘었어요`
          : ` · 본전까지 ${formatManwon(remaining)}만원 남았어요`}
      </div>
      <BreakEvenChart revenues={revenues} target={target} reachedIndex={reachedIndex} />
      <div className="rd-axis num">
        <span>{month}.1</span>
        <span>
          {month}.{today.getDate()}
        </span>
      </div>
      <p className="rd-foot">
        한 달 고정비 {formatWon(fixedCost)}
        {isFixedEstimated && ' (이번 달 입력 전이라 지난달 값)'} ÷ 공헌이익률 {(contributionRate * 100).toFixed(1)}%
        (최근 30일)
      </p>
    </>
  )
}

interface ChartProps {
  revenues: number[]
  target: number
  /** 손익분기점을 넘은 날의 위치. 아직 넘지 않았으면 -1 */
  reachedIndex: number
}

function BreakEvenChart({ revenues, target, reachedIndex }: ChartProps) {
  const max = Math.max(target, revenues[revenues.length - 1]) * 1.08
  const xOf = (index: number) => (revenues.length > 1 ? (index * WIDTH) / (revenues.length - 1) : 0)
  const yOf = (revenue: number) => HEIGHT - (revenue / max) * HEIGHT
  const toTopPercent = (y: number) => `${((y / VIEW_HEIGHT) * 100).toFixed(1)}%`

  const targetY = yOf(target)
  const line = revenues
    .map((revenue, index) => `${index ? 'L' : 'M'}${xOf(index).toFixed(1)},${yOf(revenue).toFixed(1)}`)
    .join(' ')
  const area = `${line} L${xOf(revenues.length - 1)},${HEIGHT} L0,${HEIGHT} Z`
  const reachedPoint = reachedIndex >= 0 ? { x: xOf(reachedIndex), y: yOf(revenues[reachedIndex]) } : null

  return (
    <div className="rd-bep">
      <svg
        viewBox={`0 0 ${WIDTH} ${VIEW_HEIGHT}`}
        style={{ display: 'block', width: '100%', height: 'auto' }}
        role="img"
        aria-label="이번 달 누적 매출과 손익분기점"
      >
        <defs>
          <clipPath id="rd-above">
            <rect x="0" y="0" width={WIDTH} height={targetY} />
          </clipPath>
        </defs>
        {revenues.length > 1 && (
          <>
            <path d={area} fill="var(--rd-line)" />
            <path d={area} fill="var(--rd-green-w)" clipPath="url(#rd-above)" />
          </>
        )}
        <path d={`M0,${targetY} L${WIDTH},${targetY}`} stroke="var(--rd-mut)" strokeWidth="1" strokeDasharray="4 3" />
        <path d={line} fill="none" stroke="var(--rd-ink)" strokeWidth="1.6" strokeLinejoin="round" />
        {reachedPoint && (
          <circle
            cx={reachedPoint.x}
            cy={reachedPoint.y}
            r="4"
            fill="var(--rd-green)"
            stroke="#fff"
            strokeWidth="1.5"
          />
        )}
      </svg>
      <span className="lab" style={{ left: 4, top: toTopPercent(targetY - 22), color: 'var(--rd-ink2)' }}>
        본전선 {formatManwon(target)}만원
      </span>
      {reachedPoint && (
        <>
          <span className="lab" style={{ right: 6, top: toTopPercent(targetY - 24), color: 'var(--rd-green-t)' }}>
            ↑ 여기부터 진짜 내 돈
          </span>
          <div
            className="pet"
            style={{
              left: `calc(${((reachedPoint.x / WIDTH) * 100).toFixed(1)}% - 62px)`,
              top: `calc(${toTopPercent(reachedPoint.y)} - 78px)`,
            }}
          >
            <img src="/img/mascot-happy.webp" width="46" height="58" alt="" />
            <span>{reachedIndex + 1}일에 본전!</span>
          </div>
        </>
      )}
    </div>
  )
}

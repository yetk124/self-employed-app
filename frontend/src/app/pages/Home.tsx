import TransactionList from '../components/TransactionList'
import { dailyGoal, dayStats, isOffDay } from '../lib/calc'
import { now, todayKey } from '../lib/date'
import { listTransactions } from '../lib/insights'
import { getStarterProgress } from '../lib/starter'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'
import BannerCarousel from './home/BannerCarousel'
import HomeHero from './home/HomeHero'
import MonthCard from './home/MonthCard'
import StarterCard from './home/StarterCard'
import TodayCard from './home/TodayCard'
import WeekCard from './home/WeekCard'
import type { TodayStatus } from './home/todayStatus'

const RECENT_TRANSACTIONS = 5

export default function Home() {
  const state = useStore()
  const today = todayKey()
  const stats = dayStats(state, today)
  const goal = dailyGoal(state)
  const starter = getStarterProgress(state)
  const hasSales = stats.count > 0
  const status: TodayStatus = {
    revenue: stats.revenue,
    goal,
    goalPercent: Math.min(100, Math.round((stats.revenue / goal) * 100)),
    hasSales,
    isGoalReached: hasSales && stats.revenue >= goal,
    isOff: !hasSales && isOffDay(state, today),
  }

  return (
    <>
      <HomeHero status={status} isFirstVisit={!starter.sale} />
      <div className="rd-stack rd-enter">
        <TodayCard status={status} />
        {starter.isVisible ? <StarterCard progress={starter} /> : <BannerCarousel />}
        {starter.sale && (
          <>
            <MonthCard />
            <WeekCard />
          </>
        )}
        <RecentTransactions />
      </div>
    </>
  )
}

function RecentTransactions() {
  const state = useStore()
  const { go } = useUi()
  const today = now()
  const transactions = listTransactions(state, today.getFullYear(), today.getMonth()).slice(0, RECENT_TRANSACTIONS)
  if (!transactions.length) return null
  return (
    <section className="rd-card" style={{ paddingBottom: 10 }} aria-labelledby="h-tx">
      <div className="rd-ch" style={{ marginBottom: 4 }}>
        <h2 className="rd-h2" id="h-tx">
          최근 거래
        </h2>
        <button className="rd-aside" onClick={() => go('/ledger#sec-mtx')}>
          전체보기
        </button>
      </div>
      <TransactionList transactions={transactions} />
    </section>
  )
}

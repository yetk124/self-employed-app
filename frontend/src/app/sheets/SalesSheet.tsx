import { useState } from 'react'
import { toast } from '@/shared/toast'
import Icon from '../components/Icon'
import MenuThumbnail from '../components/MenuThumbnail'
import MoneyInput from '../components/MoneyInput'
import Sheet from '../components/Sheet'
import { dayStats, menuAt } from '../lib/calc'
import { classNames } from '../lib/classNames'
import { formatDay, shiftDateKey, todayKey } from '../lib/date'
import { formatWon } from '../lib/format'
import { store, useStore } from '../state/store'
import { useUi } from '../state/ui'
import type { AppState, Menu } from '../types'

const MAX_COUNT = 9999
const COPY_LOOKBACK_DAYS = 14

/** 최근 2주 안에서 판매 기록이 있는 가장 가까운 날 */
function findPreviousSaleDate(state: AppState, date: string) {
  return Array.from({ length: COPY_LOOKBACK_DAYS }, (_, i) => shiftDateKey(date, -(i + 1))).find(
    (candidate) => dayStats(state, candidate).count > 0,
  )
}

function relativeDayLabel(date: string) {
  if (date === todayKey()) return '오늘'
  return date === shiftDateKey(todayKey(), -1) ? '어제' : ''
}

export default function SalesSheet() {
  const { menus } = useStore()
  return menus.length ? <SalesForm /> : <NoMenuSheet />
}

function NoMenuSheet() {
  const { open } = useUi()
  return (
    <Sheet
      title="판매 입력"
      foot={
        <button className="btn primary block" onClick={() => open({ kind: 'menu' })}>
          첫 메뉴 추가하기
        </button>
      }
    >
      <div className="rd-blank">
        <img src="/img/mascot.webp" width="96" height="120" alt="" />
        <b>메뉴를 먼저 하나 추가해 주세요</b>
        <p>이름과 가격만 넣으면 바로 판매를 입력할 수 있어요.</p>
      </div>
    </Sheet>
  )
}

/** 저장 버튼 없이 개수를 바꾸는 즉시 저장한다. */
function SalesForm() {
  const state = useStore()
  const { selectedDate: date, channelId, close, suggestLogin } = useUi()
  const channel = state.channels.find(({ id }) => id === channelId) ?? state.channels[0]
  const stats = dayStats(state, date)

  const finish = () => {
    if (!stats.count) {
      close()
      return
    }
    toast(`저장했어요. ${relativeDayLabel(date) || formatDay(date)} ${formatWon(stats.profit)} 남았어요.`)
    suggestLogin()
  }

  return (
    <Sheet
      title="판매 입력"
      foot={
        <>
          <div className="sl-sum num">
            <span>
              {stats.count}개 · 매출 {formatWon(stats.revenue)}
            </span>
            <b className={stats.profit < 0 ? 'loss' : ''}>{formatWon(stats.profit)} 남음</b>
          </div>
          <button className="btn primary" onClick={finish}>
            {stats.count ? '입력 완료' : '닫기'}
          </button>
        </>
      }
    >
      <DateNav date={date} />
      <ChannelTabs date={date} selectedId={channel.id} />
      <CopyPreviousSales date={date} hasSales={stats.count > 0} />
      <ul className="list sl-list">
        {state.menus.map((menu) => (
          <MenuCountRow key={menu.id} menu={menu} date={date} channelId={channel.id} />
        ))}
      </ul>
      <AdjustmentFields date={date} />
    </Sheet>
  )
}

function DateNav({ date }: { date: string }) {
  const { setSelectedDate } = useUi()
  const relativeLabel = relativeDayLabel(date)
  return (
    <div className="sl-date">
      <button onClick={() => setSelectedDate(shiftDateKey(date, -1))} aria-label="하루 전">
        <Icon name="left" />
      </button>
      <span className="num">
        {formatDay(date)}
        {relativeLabel && <em>{relativeLabel}</em>}
      </span>
      <button onClick={() => setSelectedDate(shiftDateKey(date, 1))} disabled={date >= todayKey()} aria-label="하루 뒤">
        <Icon name="right" />
      </button>
    </div>
  )
}

function ChannelTabs({ date, selectedId }: { date: string; selectedId: string }) {
  const { channels, sales } = useStore()
  const { setChannelId } = useUi()
  const countOf = (channelId: string) =>
    Object.values(sales[date] ?? {}).reduce((sum, byChannel) => sum + (byChannel[channelId] || 0), 0)
  return (
    <div className="sl-ch">
      <div
        className="seg2"
        role="tablist"
        aria-label="판매 채널"
        style={{ gridTemplateColumns: `repeat(${channels.length},1fr)` }}
      >
        {channels.map(({ id, name }) => (
          <button key={id} role="tab" aria-selected={id === selectedId} onClick={() => setChannelId(id)}>
            {name}
            <span className="num">{countOf(id)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function CopyPreviousSales({ date, hasSales }: { date: string; hasSales: boolean }) {
  const state = useStore()
  const [copied, setCopied] = useState<{ date: string; sales: string } | null>(null)

  if (hasSales) {
    // 불러온 뒤 고친 내용까지 지우지 않도록, 고치기 전에만 되돌릴 수 있다
    if (copied?.date !== date || copied.sales !== JSON.stringify(state.sales[date])) return null
    const undo = () => {
      store.update((draft) => {
        draft.sales[date] = {}
      })
      setCopied(null)
    }
    return (
      <div className="sl-copy done" role="status">
        <span>지난 판매를 불러왔어요. 다른 것만 고쳐 주세요.</span>
        <button className="link" onClick={undo}>
          되돌리기
        </button>
      </div>
    )
  }

  const previousDate = findPreviousSaleDate(state, date)
  if (!previousDate) return null
  const copy = () => {
    store.update((draft) => {
      draft.sales[date] = structuredClone(draft.sales[previousDate])
    })
    setCopied({ date, sales: JSON.stringify(state.sales[previousDate]) })
  }
  return (
    <button className="sl-copy" onClick={copy}>
      <span>
        <b>{formatDay(previousDate)}과 똑같이 채우기</b>
        <small className="num">{dayStats(state, previousDate).count}개를 불러온 뒤 다른 것만 고치면 돼요</small>
      </span>
      <Icon name="chevron" />
    </button>
  )
}

function MenuCountRow({ menu, date, channelId }: { menu: Menu; date: string; channelId: string }) {
  const state = useStore()
  const count = state.sales[date]?.[menu.id]?.[channelId] || 0

  const setCount = (next: number) =>
    store.update((draft) => {
      const day = (draft.sales[date] ??= {})
      const byChannel = (day[menu.id] ??= {})
      byChannel[channelId] = Math.min(MAX_COUNT, Math.max(0, next))
    })

  return (
    <li className={classNames('li', count > 0 && 'on')}>
      <MenuThumbnail src={menu.img} isTakeout={channelId === 'takeout'} />
      <div className="grow">
        <div className="t">{menu.name}</div>
        <div className="s num">{formatWon(menuAt(menu, date).price)}</div>
      </div>
      <div className="step">
        <button onClick={() => setCount(count - 1)} disabled={!count} aria-label={`${menu.name} 빼기`}>
          −
        </button>
        <input
          className="num"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          name={`cnt-${menu.id}`}
          value={count || ''}
          placeholder="0"
          onFocus={(event) => event.target.select()}
          onChange={(event) => setCount(Number(event.target.value.replace(/\D/g, '')))}
          aria-label={`${menu.name} 판매 개수`}
        />
        <button className="plus" onClick={() => setCount(count + 1)} aria-label={`${menu.name} 더하기`}>
          +
        </button>
      </div>
    </li>
  )
}

function AdjustmentFields({ date }: { date: string }) {
  const { adj } = useStore()
  const [isOpen, setIsOpen] = useState(false)
  const { disc: discount, ref: refund } = adj[date] ?? { disc: 0, ref: 0 }

  const save = (disc: number, ref: number) =>
    store.update((draft) => {
      if (disc || ref) draft.adj[date] = { disc, ref }
      else delete draft.adj[date]
    })

  if (!isOpen && !discount && !refund) {
    return (
      <button className="sl-more" onClick={() => setIsOpen(true)}>
        <Icon name="plus" />
        할인·환불이 있었어요
      </button>
    )
  }
  return (
    <div className="grid2">
      <label className="field">
        <span>할인한 금액</span>
        <MoneyInput
          name="adj-disc"
          value={discount}
          placeholder="0"
          onChange={(digits) => save(Number(digits), refund)}
        />
      </label>
      <label className="field">
        <span>환불한 금액</span>
        <MoneyInput
          name="adj-ref"
          value={refund}
          placeholder="0"
          onChange={(digits) => save(discount, Number(digits))}
        />
      </label>
    </div>
  )
}

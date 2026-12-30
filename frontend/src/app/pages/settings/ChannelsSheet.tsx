import Icon from '../../components/Icon'
import Sheet from '../../components/Sheet'
import { createId } from '../../lib/format'
import { store, useStore } from '../../state/store'
import type { Channel } from '../../types'
import DoneButton from './DoneButton'

const toAmount = (value: string) => Math.max(0, Number(value) || 0)

export default function ChannelsSheet({ onClose }: { onClose: () => void }) {
  const { channels } = useStore()

  const update = (id: string, changes: Partial<Channel>) =>
    store.update((draft) => {
      draft.channels = draft.channels.map((channel) => (channel.id === id ? { ...channel, ...changes } : channel))
    })
  const remove = (id: string) =>
    store.update((draft) => {
      draft.channels = draft.channels.filter((channel) => channel.id !== id)
    })
  const add = () =>
    store.update((draft) => {
      draft.channels.push({ id: createId(), name: '새 채널', fee: 0, fixed: 0 })
    })

  return (
    <Sheet title="판매 채널" onClose={onClose} foot={<DoneButton onClick={onClose} />}>
      <p className="rd-foot" style={{ margin: '0 0 14px' }}>
        카드 수수료율과 포장 용기 값을 내 가게 기준으로 바꿔 주세요.
      </p>
      <div className="rd-chan h">
        <span>채널</span>
        <span>수수료 %</span>
        <span>개당 비용</span>
        <span />
      </div>
      {channels.map(({ id, name, fee, fixed }) => (
        <div className="rd-chan" key={id}>
          <input
            autoComplete="off"
            name={`ch-n-${id}`}
            value={name}
            onChange={(event) => update(id, { name: event.target.value })}
            aria-label="채널 이름"
          />
          <input
            autoComplete="off"
            name={`ch-f-${id}`}
            className="num"
            type="number"
            step="0.1"
            min="0"
            value={fee}
            onChange={(event) => update(id, { fee: toAmount(event.target.value) })}
            aria-label="수수료 %"
          />
          <input
            autoComplete="off"
            name={`ch-x-${id}`}
            className="num"
            type="number"
            step="10"
            min="0"
            value={fixed || 0}
            onChange={(event) => update(id, { fixed: toAmount(event.target.value) })}
            aria-label="개당 추가비용(원)"
          />
          <button aria-label="채널 삭제" disabled={channels.length < 2} onClick={() => remove(id)}>
            <Icon name="close" width={18} height={18} />
          </button>
        </div>
      ))}
      <button className="rd-dash" style={{ width: '100%', marginTop: 10 }} onClick={add}>
        <Icon name="plus" width={18} height={18} />
        채널 추가
      </button>
    </Sheet>
  )
}

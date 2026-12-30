import { useEffect, useRef, useState } from 'react'
import { toast } from '@/shared/toast'
import { isSynced } from '../../api/sync'
import Icon from '../../components/Icon'
import { BIZ_TEMPLATES } from '../../data/templates'
import { listStores, switchStore, type StoreEntry } from '../../lib/stores'
import { useStore } from '../../state/store'
import type { BizKey } from '../../types'
import { updateSettings } from './updateSettings'

const bizTypeLabel = (bizType: BizKey) => BIZ_TEMPLATES[bizType]?.label ?? '기타'

export default function StoreSwitcher({ onAdd }: { onAdd: () => void }) {
  const { settings, tpl: bizType, menus } = useStore()
  const [stores, setStores] = useState<StoreEntry[]>([])
  const [isSwitching, setIsSwitching] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const synced = isSynced()

  useEffect(() => {
    let isCurrent = true
    listStores()
      .then((list) => {
        if (!isCurrent) return
        setStores(list)
        listRef.current?.scrollTo({ left: 0 })
      })
      .catch(() => isCurrent && setStores([]))
    return () => {
      isCurrent = false
    }
  }, [synced, settings.store, bizType])

  const select = async (entry: StoreEntry) => {
    setIsSwitching(true)
    try {
      await switchStore(entry)
      setStores(await listStores())
      toast(`${entry.name}(으)로 바꿨어요.`)
    } catch {
      toast('가게를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setIsSwitching(false)
    }
  }

  return (
    <div className="rd-store">
      <small>내 가게</small>
      <div className="rd-stores" ref={listRef}>
        <div className="rd-store-card">
          <img src={`/img/biz/${bizType}.webp`} width="44" height="44" alt="" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="k">지금 보는 가게</div>
            <input
              aria-label="가게 이름"
              name="set-store"
              autoComplete="off"
              value={settings.store}
              placeholder="가게 이름"
              onChange={(event) => updateSettings({ store: event.target.value })}
            />
            <div className="s">
              {bizTypeLabel(bizType)} · 메뉴 {menus.length}
            </div>
          </div>
        </div>
        {stores
          .filter((entry) => !entry.cur)
          .map((entry) => (
            <button
              key={entry.key}
              className="rd-store-card other"
              disabled={isSwitching}
              onClick={() => void select(entry)}
            >
              <img src={`/img/biz/${entry.tpl}.webp`} width="44" height="44" alt="" />
              <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                <div className="k">눌러서 바꾸기</div>
                <div className="nm">{entry.name}</div>
                <div className="s">{bizTypeLabel(entry.tpl)}</div>
              </div>
            </button>
          ))}
        <button className="rd-store-add" onClick={onAdd}>
          <Icon name="plus" width={20} height={20} />
          가게 추가
        </button>
      </div>
    </div>
  )
}

import { store } from '../../state/store'
import type { Settings } from '../../types'

export function updateSettings(changes: Partial<Settings>) {
  store.update((draft) => {
    Object.assign(draft.settings, changes)
  })
}

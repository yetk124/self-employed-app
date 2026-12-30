/** 첫날 할 일(메뉴 확인, 판매 입력, 고정비 입력)의 진행 상태 */
import type { AppState } from '../types'
import { dayStats } from './calc'
import { readText, removeItem, writeText } from './storage'

const MENU_CHECKED_KEY = 'domain.menuChecked'
/** 판매를 이만큼 입력한 가게에는 할 일을 더 보여 주지 않는다 */
const EXPERIENCED_SALE_DAYS = 3

/** 템플릿 메뉴의 가격을 확인했다고 이 기기에 기록한다. */
export const markMenuChecked = () => writeText(MENU_CHECKED_KEY, '1')

/** 새 템플릿을 넣으면 가격을 다시 확인해야 한다. */
export const resetMenuChecked = () => removeItem(MENU_CHECKED_KEY)

export function getStarterProgress(state: AppState) {
  const saleDays = Object.keys(state.sales).filter((date) => dayStats(state, date).count > 0).length
  const hasEditedMenu = state.menus.some((menu) => (menu.hist?.length ?? 0) > 1)
  const menu = state.menus.length > 0 && (readText(MENU_CHECKED_KEY) === '1' || hasEditedMenu)
  const sale = saleDays > 0
  const fixed = state.fixed.length > 0
  const doneCount = [menu, sale, fixed].filter(Boolean).length
  return { menu, sale, fixed, doneCount, isVisible: saleDays < EXPERIENCED_SALE_DAYS && doneCount < 3 }
}

import type { AppState } from '../types'
import { dayStats } from './calc'

const KEY = 'domain.menuChecked'

/** 템플릿 메뉴 가격을 내 가게 기준으로 확인했는지 (이 기기에만 저장) */
export function markMenuChecked() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    /* 저장이 막힌 브라우저에서는 안내가 계속 보일 뿐이라 무시 */
  }
}
const menuChecked = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** 첫날 할 일 3가지를 어디까지 했는지 */
export function starter(S: AppState) {
  const saleDays = Object.keys(S.sales).filter((k) => dayStats(S, k).cnt > 0).length
  const menu = S.menus.length > 0 && (menuChecked() || S.menus.some((m) => (m.hist?.length ?? 0) > 1))
  const sale = saleDays > 0
  const fixed = S.fixed.length > 0
  // 며칠 써 본 가게에는 더 보여주지 않아요
  return {
    menu,
    sale,
    fixed,
    done: [menu, sale, fixed].filter(Boolean).length,
    show: saleDays < 3 && !(menu && sale && fixed),
  }
}

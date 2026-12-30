export interface TodayStatus {
  revenue: number
  goal: number
  /** 목표 달성률 (0~100) */
  goalPercent: number
  hasSales: boolean
  isGoalReached: boolean
  /** 휴무일이고 판매 기록도 없음 */
  isOff: boolean
}

type Greeting = [first: string, second: string]

export function greetingFor(status: TodayStatus, hour: number, isFirstVisit: boolean): Greeting {
  if (isFirstVisit) return ['반가워요 사장님', '첫 장부를 시작해 볼까요']
  if (status.isGoalReached) return ['오늘 목표를 채웠어요', '정말 고생 많았어요']
  if (status.isOff) return ['오늘은 쉬는 날', '푹 쉬고 내일 만나요']
  if (hour < 11) return ['좋은 아침이에요', '오늘 장사도 화이팅']
  if (hour < 15) return ['점심 장사 시간이에요', '오늘도 화이팅']
  if (hour < 21) return ['저녁 장사 시간이에요', '조금만 더 힘내요']
  return ['오늘도 수고했어요', '마감 정리만 남았어요']
}

export function mascotLinesFor(status: TodayStatus): string[] {
  if (status.isGoalReached) return ['오늘 목표 달성! 최고예요', '이 기세로 이번 달도 가요!', '사장님 오늘 대박이에요']
  if (status.hasSales) {
    return ['조금만 더 힘내요!', `목표까지 ${100 - status.goalPercent}% 남았어요`, '오늘도 잘하고 있어요']
  }
  if (status.isOff) return ['오늘은 푹 쉬어요', '쉬는 것도 장사예요']
  return ['오늘도 화이팅!', '영업 끝나면 저를 불러주세요', '재료 준비 잘 했나요?']
}

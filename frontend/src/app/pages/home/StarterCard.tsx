import Icon from '../../components/Icon'
import type { getStarterProgress } from '../../lib/starter'
import { useStore } from '../../state/store'
import { useUi } from '../../state/ui'

export default function StarterCard({ progress }: { progress: ReturnType<typeof getStarterProgress> }) {
  const hasMenus = useStore().menus.length > 0
  const { go, open, openTodaySales } = useUi()
  const steps = [
    {
      isDone: progress.menu,
      title: hasMenus ? '메뉴 가격 확인하기' : '첫 메뉴 추가하기',
      description: hasMenus ? '미리 넣어 둔 가격을 우리 가게 가격으로 바꿔요' : '이름과 가격만 넣으면 돼요',
      start: () => (hasMenus ? go('/manage') : open({ kind: 'menu' })),
    },
    {
      isDone: progress.sale,
      title: '오늘 판매 입력하기',
      description: '팔린 개수만 넣으면 이익이 나와요',
      start: openTodaySales,
    },
    {
      isDone: progress.fixed,
      title: '월세·공과금 넣기',
      description: '얼마를 팔아야 본전인지 알 수 있어요',
      start: () => open({ kind: 'fixedCost' }),
    },
  ]
  const nextIndex = steps.findIndex((step) => !step.isDone)

  return (
    <section className="rd-card rd-start" aria-labelledby="h-start">
      <div className="rd-ch">
        <h2 className="rd-h2" id="h-start">
          이 세 가지만 하면 준비 끝
        </h2>
        <span className="rd-aside num">{progress.doneCount} / 3</span>
      </div>
      <ol>
        {steps.map(({ isDone, title, description, start }, index) => (
          <li key={title} className={isDone ? 'ok' : index === nextIndex ? 'next' : ''}>
            <button onClick={start}>
              <i aria-hidden="true">{isDone ? <Icon name="check" /> : index + 1}</i>
              <span>
                <b>{title}</b>
                <small>{isDone ? '완료했어요' : description}</small>
              </span>
              <Icon name="chevron" />
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

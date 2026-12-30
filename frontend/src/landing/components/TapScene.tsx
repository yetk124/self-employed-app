import { useEffect, useRef, useState } from 'react'
import InView from './InView'
import { isMotionPaused, prefersReducedMotion, useIsPlaying } from './motion'

const MENUS = [
  { name: '김치찌개', profit: 5770, initialCount: 6 },
  { name: '제육볶음', profit: 7265, initialCount: 4 },
  { name: '된장찌개', profit: 4735, initialCount: 3 },
]
const INITIAL_COUNTS = MENUS.map(({ initialCount }) => initialCount)
/** 손가락이 누르는 메뉴 순서 */
const TAP_ORDER = [0, 1, 0, 2, 1, 0]
/** 숫자가 계속 커지지 않게 이만큼 누르면 처음으로 되돌린다. */
const TAPS_PER_CYCLE = TAP_ORDER.length * 3
const TAP_INTERVAL_MS = 1100
const COUNT_DELAY_MS = 180
const BUMP_END_MS = 400

/** + 버튼을 누를 때마다 오늘 이익이 올라가는 장면 */
export default function TapScene() {
  return (
    <InView className="scene sc-tap" aria-hidden="true" loop>
      <SalesDemo />
    </InView>
  )
}

function SalesDemo() {
  const isPlaying = useIsPlaying()
  const [counts, setCounts] = useState(INITIAL_COUNTS)
  const [tapCount, setTapCount] = useState(0)
  const [bumpedIndex, setBumpedIndex] = useState<number | null>(null)
  const buttonRefs = useRef<(HTMLSpanElement | null)[]>([])
  const fingerRef = useRef<HTMLSpanElement>(null)
  const totalProfit = MENUS.reduce((sum, { profit }, index) => sum + profit * counts[index], 0)

  useEffect(() => {
    if (!isPlaying || prefersReducedMotion()) return
    const timer = setInterval(() => {
      if (!isMotionPaused()) setTapCount((count) => count + 1)
    }, TAP_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [isPlaying])

  useEffect(() => {
    if (!tapCount) return
    const target = TAP_ORDER[(tapCount - 1) % TAP_ORDER.length]
    moveFinger(fingerRef.current, buttonRefs.current[target])

    const countTimer = setTimeout(() => {
      setCounts((current) =>
        tapCount % TAPS_PER_CYCLE ? current.map((count, i) => (i === target ? count + 1 : count)) : INITIAL_COUNTS,
      )
      setBumpedIndex(target)
    }, COUNT_DELAY_MS)
    const bumpTimer = setTimeout(() => setBumpedIndex(null), BUMP_END_MS)
    return () => {
      clearTimeout(countTimer)
      clearTimeout(bumpTimer)
    }
  }, [tapCount])

  return (
    <>
      <div className="mini">
        {MENUS.map(({ name }, index) => (
          <div className="mrow" key={name}>
            <span>{name}</span>
            <span className={bumpedIndex === index ? 'cnt num bump' : 'cnt num'}>{counts[index]}</span>
            <span
              className="plus"
              ref={(element) => {
                buttonRefs.current[index] = element
              }}
            >
              +
            </span>
          </div>
        ))}
        <span className="finger" ref={fingerRef} />
      </div>
      <img
        loading="lazy"
        decoding="async"
        className="pet-s"
        src="/img/mascot-happy.webp"
        width={161}
        height={205}
        alt=""
      />
      <span className={`say say-w tail-br total${tapCount ? ' up' : ''}`} key={totalProfit}>
        <small>오늘 이익</small>
        <b className="num">{totalProfit.toLocaleString('ko-KR')}원</b>
      </span>
    </>
  )
}

function moveFinger(finger: HTMLElement | null, button: HTMLElement | null) {
  if (!finger || !button) return
  finger.style.left = `${button.offsetLeft - 4}px`
  finger.style.top = `${button.offsetTop - 4}px`
  // 같은 애니메이션을 다시 시작하려면 클래스를 뺀 상태로 한 번 그려야 한다
  finger.classList.remove('tap')
  void finger.offsetWidth
  finger.classList.add('tap')
}

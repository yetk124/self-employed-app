import { useState } from 'react'
import Icon from '../../components/Icon'
import { store } from '../../state/store'
import { useUi } from '../../state/ui'

const GUIDE = [
  {
    img: '/img/guide1.webp',
    t: '영수증을 네모 안에 맞춰 찍어요',
    d: '마트·시장 영수증 그대로 괜찮아요. 구겨졌으면 살짝 펴 주세요.',
  },
  {
    img: '/img/guide2.webp',
    t: '읽어 온 품목을 확인해요',
    d: '품목·양·금액이 자동으로 채워져요. 틀린 칸만 눌러서 고치면 돼요.',
  },
  {
    img: '/img/guide3.webp',
    t: '저장하면 단가가 바로 바뀌어요',
    d: '1g당 가격이 갱신되고, 원가가 바뀐 메뉴까지 한 번에 알려 드려요.',
  },
]

/** 영수증 처음 쓸 때 3장 사용법 */
export default function Guide({ thenReceipt }: { thenReceipt: boolean }) {
  const { open, close } = useUi()
  const [i, setI] = useState(0)
  const g = GUIDE[i],
    last = i === GUIDE.length - 1
  const done = (go: boolean) => {
    store.update((s) => {
      s.ocrGuideSeen = true
    })
    if (go && thenReceipt) open({ kind: 'receipt' })
    else close()
  }
  return (
    <div className="gmask" onClick={(e) => e.target === e.currentTarget && done(false)}>
      <div className="guide" role="dialog" aria-modal="true" aria-labelledby="g-t">
        <button className="x g-x" onClick={() => done(false)} aria-label="닫기">
          <Icon name="x" width={20} height={20} />
        </button>
        <p className="g-k">영수증으로 단가 넣기</p>
        <div className="g-shot">
          <span className="g-num num">{i + 1}</span>
          <img src={g.img} width="480" height="1038" alt={`${g.t} 화면 예시`} />
        </div>
        <h2 id="g-t" className="g-t">
          {g.t}
        </h2>
        <p className="g-d">{g.d}</p>
        <div className="g-dots" aria-label={`${i + 1} / ${GUIDE.length}단계`}>
          {GUIDE.map((_, j) => (
            <i key={j} className={j === i ? 'on' : ''} />
          ))}
        </div>
        <div className="g-btns">
          {i > 0 && (
            <button className="btn" onClick={() => setI(i - 1)}>
              이전
            </button>
          )}
          <button
            className="btn primary"
            style={{ flex: 1 }}
            autoFocus
            onClick={() => (last ? done(true) : setI(i + 1))}
          >
            {last ? '영수증 찍으러 가기' : '다음'}
          </button>
        </div>
        {!last && thenReceipt && (
          <button className="rd-plain" onClick={() => done(true)}>
            건너뛰고 바로 찍기
          </button>
        )}
      </div>
    </div>
  )
}

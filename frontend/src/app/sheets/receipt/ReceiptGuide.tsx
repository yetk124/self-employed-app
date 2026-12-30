import { useState } from 'react'
import Icon from '../../components/Icon'
import { store } from '../../state/store'
import { useUi } from '../../state/ui'

const PAGES = [
  {
    image: '/img/guide1.webp',
    title: '영수증을 네모 안에 맞춰 찍어요',
    description: '마트·시장 영수증 그대로 괜찮아요. 구겨졌으면 살짝 펴 주세요.',
  },
  {
    image: '/img/guide2.webp',
    title: '읽어 온 품목을 확인해요',
    description: '품목·양·금액이 자동으로 채워져요. 틀린 칸만 눌러서 고치면 돼요.',
  },
  {
    image: '/img/guide3.webp',
    title: '저장하면 단가가 바로 바뀌어요',
    description: '1g당 가격이 갱신되고, 원가가 바뀐 메뉴까지 한 번에 알려 드려요.',
  },
]

export default function ReceiptGuide() {
  const { open, close } = useUi()
  const [pageIndex, setPageIndex] = useState(0)
  const { image, title, description } = PAGES[pageIndex]
  const isLast = pageIndex === PAGES.length - 1

  const markSeen = () =>
    store.update((draft) => {
      draft.ocrGuideSeen = true
    })
  const dismiss = () => {
    markSeen()
    close()
  }
  const startReceipt = () => {
    markSeen()
    open({ kind: 'receipt' })
  }

  return (
    <div className="gmask" onClick={(event) => event.target === event.currentTarget && dismiss()}>
      <div className="guide" role="dialog" aria-modal="true" aria-labelledby="g-t">
        <button className="x g-x" onClick={dismiss} aria-label="닫기">
          <Icon name="close" width={20} height={20} />
        </button>
        <p className="g-k">영수증으로 단가 넣기</p>
        <div className="g-shot">
          <span className="g-num num">{pageIndex + 1}</span>
          <img src={image} width="480" height="1038" alt={`${title} 화면 예시`} />
        </div>
        <h2 id="g-t" className="g-t">
          {title}
        </h2>
        <p className="g-d">{description}</p>
        <div className="g-dots" aria-label={`${pageIndex + 1} / ${PAGES.length}단계`}>
          {PAGES.map((page, index) => (
            <i key={page.title} className={index === pageIndex ? 'on' : ''} />
          ))}
        </div>
        <div className="g-btns">
          {pageIndex > 0 && (
            <button className="btn" onClick={() => setPageIndex(pageIndex - 1)}>
              이전
            </button>
          )}
          <button
            className="btn primary"
            style={{ flex: 1 }}
            autoFocus
            onClick={() => (isLast ? startReceipt() : setPageIndex(pageIndex + 1))}
          >
            {isLast ? '영수증 찍으러 가기' : '다음'}
          </button>
        </div>
        {!isLast && (
          <button className="rd-plain" onClick={startReceipt}>
            건너뛰고 바로 찍기
          </button>
        )}
      </div>
    </div>
  )
}

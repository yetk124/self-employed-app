import InView from '../../components/InView'
import { REEL, STICKER_ROWS } from '../../content/home'

export default function FeatureCards() {
  return (
    <div className="grid2">
      <article className="feat">
        <StickerPanel />
        <h3>메뉴별 실제 마진</h3>
        <p>
          판매가에서 원가와 수수료를 빼고
          <br />
          메뉴 하나 팔 때 남는 돈을 보여줘요
        </p>
      </article>
      <article className="feat">
        <ProfitPanel />
        <h3>오늘 이익 한눈에</h3>
        <p>
          영업 끝나고 +/− 버튼으로 1분 입력하면
          <br />
          오늘 남은 돈이 바로 나와요
        </p>
      </article>
      <article className="feat">
        <ChannelPanel />
        <h3>배달앱 수수료까지 빼고</h3>
        <p>
          같은 메뉴도 홀·배달앱마다 남는 돈이 달라요
          <br />
          채널별로 나눠서 보여줘요
        </p>
      </article>
      <article className="feat">
        <ReminderPanel />
        <h3>영업 마감 정리 알림</h3>
        <p>
          가게 문 닫을 시간에 알림이 와요
          <br />
          잊지 않고 매일 1분이면 정리 끝
        </p>
      </article>
    </div>
  )
}

function StickerPanel() {
  return (
    <InView className="panel" aria-hidden="true">
      <div className="rows">
        {STICKER_ROWS.map(({ className, stickers, isPaleFirst }) => (
          <div className={className} key={className}>
            {/* 끊김 없이 흐르도록 같은 스티커를 두 번 이어 붙인다 */}
            {[...stickers, ...stickers].map(({ label, color }, index) => (
              <div className={(index % 2 === 0) === isPaleFirst ? 'tile pe' : 'tile'} key={index}>
                <span className={`st ${color}`}>{label}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </InView>
  )
}

function ProfitPanel() {
  return (
    <InView className="panel" aria-hidden="true">
      <div className="slot">
        <div className="drum">
          <div className="win" />
          <div className="reel">
            {REEL.map((text, index) => (
              <div key={index}>{text}</div>
            ))}
          </div>
        </div>
        <div className="lever" />
      </div>
      <div className="cap">
        오늘 남은 돈 <b className="num">184,500원</b>
      </div>
    </InView>
  )
}

function ChannelPanel() {
  return (
    <InView className="panel" aria-hidden="true">
      <div className="fan">
        <div className="ch c-hall">
          <small>
            <span className="chi hall">
              <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round">
                <path d="M4 10l1.5-5h13L20 10M4 10v9h16v-9M4 10h16M9 19v-5h6v5" />
              </svg>
            </span>
            홀
          </small>
          <b className="num">5,770원</b>
          <span>수수료 0원</span>
        </div>
        <div className="ch c-bm">
          <small>
            <img
              loading="lazy"
              decoding="async"
              className="chi"
              src="/img/ch-baemin.png"
              width={72}
              height={72}
              alt=""
            />
            배달의민족
          </small>
          <b className="num">4,768원</b>
          <span>수수료 1,002원</span>
        </div>
        <div className="ch c-cp">
          <small>
            <img
              loading="lazy"
              decoding="async"
              className="chi"
              src="/img/ch-coupang.png"
              width={72}
              height={72}
              alt=""
            />
            쿠팡이츠
          </small>
          <b className="num">4,768원</b>
          <span>수수료 1,002원</span>
        </div>
      </div>
      <div className="fan-cap">김치찌개 1개 팔면 남는 돈</div>
    </InView>
  )
}

function ReminderPanel() {
  return (
    <InView className="panel" aria-hidden="true">
      <div className="bubbles">
        <div className="bub">
          <small>21:30 · domain</small>영업 마감 시간이에요. 오늘 판매를 입력해 주세요
        </div>
        <div className="bub me">+ 버튼 몇 번으로 입력 끝!</div>
        <div className="bub">
          <small>21:31 · domain</small>오늘 이익 <b className="num">184,500원</b>, 어제보다 12% 늘었어요
        </div>
        <div className="bub">
          <small>21:31 · domain</small>제일 많이 남긴 메뉴는 제육볶음이에요
        </div>
      </div>
    </InView>
  )
}

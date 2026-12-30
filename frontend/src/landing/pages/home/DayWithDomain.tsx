import CountUpWon from '../../components/CountUpWon'
import InView from '../../components/InView'
import MotionToggle from '../../components/MotionToggle'
import PhoneClip from '../../components/PhoneClip'
import PhoneFrame from '../../components/PhoneFrame'
import { SAMPLE_MONTHLY_PROFIT } from '../../content/landing'

export default function DayWithDomain() {
  return (
    <section className="band day" id="features" aria-labelledby="day-title">
      <div className="wrap">
        <div className="day-head">
          <h2 id="day-title">
            장보기부터 마감까지
            <br />
            domain이 옆에 있어요
          </h2>
          <MotionToggle />
        </div>
        <div className="bento">
          <article className="tile tile-receipt">
            <div>
              <h3>
                장 본 영수증,
                <br />
                찰칵
              </h3>
              <p>품목과 가격을 읽어 재료 단가를 바꿔요.</p>
            </div>
            <PhoneClip name="receipt" label="영수증을 찍으면 품목과 가격을 읽는 앱 화면" />
          </article>
          <article className="tile tile-price">
            <h3>500원 올리면 어떨까?</h3>
            <p>된장찌개를 8,500원에 팔면 원가율이 바로 내려가요.</p>
            <span className="price-change">원가율 41.1% → 38.7%</span>
            <PhoneClip name="price" label="된장찌개 가격을 8,500원으로 올리면 원가율이 38.7%로 내려가는 앱 화면" />
          </article>
          <article className="tile tile-alert">
            <h3>
              안 남는 메뉴는
              <br />
              먼저 알려드려요
            </h3>
            <InView className="alert-scene">
              <div className="push">
                <b>된장찌개 원가율 41%</b>
                <span>40%를 넘었어요. 가격이나 레시피 양을 점검해 보세요.</span>
              </div>
              <img
                loading="lazy"
                decoding="async"
                src="/img/mascot-sad.webp"
                width={162}
                height={205}
                alt="걱정하는 강아지 마스코트"
              />
            </InView>
          </article>
          <article className="tile tile-month">
            <InView className="month-copy">
              <h3>
                한 달 동안
                <br />
                이만큼 남았어요
              </h3>
              <strong>
                <CountUpWon amount={SAMPLE_MONTHLY_PROFIT} />
              </strong>
              <small>예시 한식당의 12월</small>
            </InView>
            <PhoneFrame>
              <img
                loading="lazy"
                decoding="async"
                src="/img/landing/metrics.webp"
                width={640}
                height={1386}
                alt="이번 달 남은 돈과 매출 흐름을 보여주는 앱 화면"
              />
            </PhoneFrame>
          </article>
        </div>
      </div>
    </section>
  )
}

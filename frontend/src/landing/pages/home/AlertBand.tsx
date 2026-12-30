export default function AlertBand() {
  return (
    <section className="alert" aria-labelledby="a-title">
      <div className="wrap">
        <img
          loading="lazy"
          decoding="async"
          className="pet"
          src="/img/mascot-angry.webp"
          width={162}
          height={205}
          alt="눈썹을 찌푸린 셰프 강아지 마스코트"
        />
        <div>
          <span className="kicker">ALERT</span>
          <h2 id="a-title">
            남는 게 없는 메뉴,
            <br />
            제가 먼저 알려드릴게요
          </h2>
          <p>
            원가율이 40%를 넘거나 식자재 값이 올라 마진이 줄어든 메뉴가 생기면 바로 알려 드려요. 영업 마감 시각에는 오늘
            판매 정리 알림도 보내요.
          </p>
          <div className="push">
            <span className="ic">
              <img loading="lazy" decoding="async" src="/img/mascot-sad.webp" width={162} height={205} alt="" />
            </span>
            <div>
              <b>제육볶음 원가율이 41%가 됐어요</b>
              <span>돼지고기 앞다리 단가가 9% 올랐어요</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

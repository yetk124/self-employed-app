import { SITE } from '@/shared/config'

export default function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap">
        <div>
          <span className="eyebrow">외식업 사장님 전용 · 베타 무료</span>
          <h1 id="hero-title">
            메뉴 하나 팔면
            <br />
            <em>얼마 남는지</em>
            <br />
            1분이면 알아요
          </h1>
          <p className="lead">
            식자재 원가와 배달앱 수수료까지 빼고, 메뉴마다 실제로 남는 돈을 계산해 드려요. 영업 끝나고 + 버튼 몇 번이면
            오늘 이익이 나와요.
          </p>
          <div className="ctas" data-hero-cta="">
            <a href={SITE.appUrl} className="btn btn-red" data-track="cta_click" data-loc="hero">
              무료로 시작하기
            </a>{' '}
            <a className="btn btn-white" href="#features" data-track="see_features">
              어떻게 쓰는지 보기
            </a>
          </div>
          <p className="note">가입 없이 바로 써 볼 수 있어요 · 한식당·카페·분식집 샘플 메뉴 제공</p>
        </div>
        <div className="stage" aria-hidden="true">
          <span className="float f1">
            <span className="say say-w tail-r">
              <small>오늘 이익</small>
              <b className="num">184,500원</b>
            </span>
          </span>{' '}
          <span className="float f2">
            <span className="say say-red tail-bl">김치찌개 +4,200원</span>
          </span>{' '}
          <span className="float f3">
            <span className="say say-mint tail-l">원가율 32%</span>
          </span>{' '}
          <img className="pet" src="/img/mascot.webp" width={341} height={428} alt="" fetchPriority="high" />{' '}
          <span className="floor" />
        </div>
      </div>
    </section>
  )
}

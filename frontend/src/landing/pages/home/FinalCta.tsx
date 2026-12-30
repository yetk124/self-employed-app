import { Link } from 'react-router'
import { SITE } from '@/shared/config'

export default function FinalCta() {
  return (
    <section className="final" aria-labelledby="z-title">
      <div className="wrap">
        <div className="box">
          <div>
            <h2 id="z-title">
              오늘 장사, 얼마 남았는지
              <br />
              지금 확인해 보세요
            </h2>
            <p>샘플 메뉴로 바로 시작하고, 가격만 우리 가게 기준으로 고치면 돼요.</p>
            <div className="ctas">
              <a href={SITE.appUrl} className="btn btn-red" data-track="cta_click" data-loc="final">
                무료로 시작하기
              </a>
              <Link to="/contact" className="btn btn-white">
                문의하기
              </Link>
            </div>
          </div>
          <img
            loading="lazy"
            decoding="async"
            className="pet"
            src="/img/mascot-happy.webp"
            width={161}
            height={205}
            alt="활짝 웃는 셰프 강아지 마스코트"
          />
        </div>
      </div>
    </section>
  )
}

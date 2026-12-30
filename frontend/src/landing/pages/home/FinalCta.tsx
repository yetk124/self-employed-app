import { SITE } from '@/shared/config'

export default function FinalCta() {
  return (
    <section className="final" aria-labelledby="final-title">
      <div className="wrap">
        <div className="final-copy">
          <h2 id="final-title">
            오늘 장사도
            <br />
            남는 장사로 만들어요
          </h2>
          <a href={SITE.appUrl} className="btn btn-red" data-track="cta_click" data-loc="final">
            무료로 시작하기
          </a>
        </div>
        <img
          loading="lazy"
          decoding="async"
          className="pet"
          src="/img/mascot-happy.webp"
          width={161}
          height={205}
          alt="활짝 웃는 강아지 마스코트"
        />
      </div>
    </section>
  )
}

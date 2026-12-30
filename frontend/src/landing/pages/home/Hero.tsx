import { SITE } from '@/shared/config'
import PhoneClip from '../../components/PhoneClip'
import { FACTS } from '../../content/landing'

export default function Hero() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap">
          <div className="hero-copy">
            <h1 id="hero-title">
              많이 팔았는데
              <br />
              왜 남는 게
              <br />
              없을까요?
            </h1>
            <p>메뉴마다 진짜 남는 돈, domain이 바로 계산해 드려요.</p>
            <div data-hero-cta="">
              <a href={SITE.appUrl} className="btn btn-light" data-track="cta_click" data-loc="hero">
                무료로 시작하기
              </a>
            </div>
          </div>
          <div className="hero-art">
            <PhoneClip name="sales" label="메뉴마다 + 버튼을 누르면 오늘 남은 돈이 올라가는 앱 화면" />
            <img
              className="pet"
              src="/img/mascot.webp"
              width={341}
              height={428}
              alt="셰프 모자를 쓴 강아지 마스코트"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>
      <ul className="facts wrap">
        {FACTS.map(({ title, detail }) => (
          <li key={title}>
            <b>{title}</b>
            <span>{detail}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

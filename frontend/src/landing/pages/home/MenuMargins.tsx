import InView from '../../components/InView'
import { MENU_MARGINS } from '../../content/landing'

const formatWon = (amount: number) => `${amount.toLocaleString('ko-KR')}원`

export default function MenuMargins() {
  return (
    <section className="band margins" id="margins" aria-labelledby="margins-title">
      <div className="wrap">
        <h2 id="margins-title">
          한 그릇 팔면
          <br />
          얼마 남을까요?
        </h2>
        <InView className="menu-cards">
          {MENU_MARGINS.map(({ name, image, price, cost }, index) => (
            <article key={name} style={{ animationDelay: `${index * 110}ms` }}>
              <div className="menu-photo">
                <img loading="lazy" decoding="async" src={image} width={240} height={240} alt={name} />
              </div>
              <div className="menu-info">
                <h3>{name}</h3>
                <b>{formatWon(price - cost)} 남아요</b>
                <span className="margin-bar">
                  <i style={{ width: `${((price - cost) / price) * 100}%` }} />
                </span>
                <span className="menu-cost">
                  <span>판매가 {formatWon(price)}</span> <span>재료비 {formatWon(cost)}</span>
                </span>
              </div>
            </article>
          ))}
        </InView>
        <p className="band-note">홀에서 1개 팔 때 기준이에요. 가격과 재료비는 앱에 들어 있는 한식당 예시예요.</p>
      </div>
    </section>
  )
}

import InView from '../../components/InView'
import { BIZ_TYPES } from '../../content/landing'

export default function BizTypes() {
  return (
    <section className="band biz" aria-labelledby="biz-title">
      <div className="wrap">
        <h2 id="biz-title">
          사장님 가게는
          <br />
          어떤 곳이에요?
        </h2>
        <p className="band-sub">업종을 고르면 가게에 맞게 시작할 수 있어요.</p>
        <InView className="biz-grid">
          {BIZ_TYPES.map(({ key, label }, index) => (
            <div key={key} style={{ animationDelay: `${index * 60}ms` }}>
              <img loading="lazy" decoding="async" src={`/img/biz/${key}.webp`} width={256} height={256} alt="" />
              {label}
            </div>
          ))}
        </InView>
      </div>
    </section>
  )
}

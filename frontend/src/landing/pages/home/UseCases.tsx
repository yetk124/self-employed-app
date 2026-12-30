import { USE_CASES } from '../../content/home'

export default function UseCases() {
  return (
    <section className="sec" id="cases" aria-labelledby="c-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="kicker">USE CASES</span>
          <h2 id="c-title">이런 사장님께 딱 맞아요</h2>
          <p>업종도, 가게 크기도 달라도 고민은 같아요. 많이 팔았는데 남는 게 얼마인지.</p>
        </div>
        <div className="cases">
          {USE_CASES.map(({ bizType, color, owner, detail, quote, result, feature }) => (
            <article className="case" key={bizType}>
              <div className="who">
                <span className="av" style={{ background: color }}>
                  {bizType}
                </span>
                <div>
                  <b>{owner}</b>
                  <span>{detail}</span>
                </div>
              </div>
              <q>{quote}</q>
              <div className="res">
                <span className="tag up">{result}</span>
                <span className="tag">{feature}</span>
              </div>
            </article>
          ))}
        </div>
        <p className="disc">
          위 사례는 서비스 기획 단계의 예시 인물이에요. 베타 테스트가 끝나면 실제 사장님 후기로 바꿀 예정이에요.
        </p>
      </div>
    </section>
  )
}

import MotionToggle from '../../components/MotionToggle'
import FeatureCards from './FeatureCards'
import Steps from './Steps'

export default function Features() {
  return (
    <section className="sec" id="features" aria-labelledby="f-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="kicker">FEATURES</span>
          <h2 id="f-title">
            계산은{' '}
            <img
              loading="lazy"
              decoding="async"
              translate="no"
              className="inline-logo"
              src="/img/logo.png"
              width={455}
              height={102}
              alt="domain"
            />
            이,
            <br />
            사장님은 장사만
          </h2>
          <p>처음 한 번만 설정하면 매일은 1분이면 끝나요.</p>
          <MotionToggle />
        </div>
        <Steps />
        <FeatureCards />
      </div>
    </section>
  )
}

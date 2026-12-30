import { Link } from 'react-router'
import { FAQS } from '../../content/home'

export default function Faq() {
  return (
    <section className="sec" id="faq" aria-labelledby="q-title" style={{ paddingTop: '0' }}>
      <div className="wrap">
        <div className="sec-head">
          <span className="kicker">FAQ</span>
          <h2 id="q-title">자주 묻는 질문</h2>
          <p>
            더 궁금한 점은 <Link to="/contact">문의하기</Link>로 남겨 주세요.
          </p>
        </div>
        <div className="faq">
          {FAQS.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}</summary>
              <div className="a">
                <p>{answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

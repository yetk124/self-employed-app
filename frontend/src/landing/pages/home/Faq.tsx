import { Link } from 'react-router'
import { FAQS } from '../../content/landing'

export default function Faq() {
  return (
    <section className="band" id="faq" aria-labelledby="faq-title">
      <div className="wrap faq-layout">
        <div>
          <h2 id="faq-title">
            자주 묻는
            <br />
            질문
          </h2>
          <p className="band-sub">
            더 궁금한 점은 <Link to="/contact">문의하기</Link>로 남겨 주세요.
          </p>
        </div>
        <div className="faq">
          {FAQS.map(({ question, answer }, index) => (
            <details key={question} open={index === 0}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

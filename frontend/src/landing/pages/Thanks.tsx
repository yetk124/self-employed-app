import { Link } from 'react-router'
import { SITE } from '@/shared/config'
import Breadcrumb from '../components/Breadcrumb'
import { readInquiry } from '../inquiry'
import Layout from '../Layout'

export default function Thanks() {
  const inquiry = readInquiry()
  return (
    <Layout
      crumb={<Breadcrumb parents={[{ label: '문의하기', to: '/contact' }]} current="접수 완료" />}
      title="문의 접수 완료 | domain"
      description="문의가 접수됐어요. 평일 기준 24시간 안에 이메일로 답변드릴게요."
    >
      <div className="wrap center">
        <img
          loading="lazy"
          decoding="async"
          className="pet"
          src="/img/mascot-happy.webp"
          width={161}
          height={205}
          alt="활짝 웃는 셰프 강아지 마스코트"
        />
        <h1>문의해 주셔서 감사해요!</h1>
        <p className="lead" style={{ marginInline: 'auto' }}>
          남겨 주신 이메일로 <b>{SITE.reply}</b>드릴게요.
        </p>
        {inquiry && (
          <dl className="summary">
            {[
              ['문의 유형', inquiry.type],
              ['이름', inquiry.name],
              ['답변 받을 이메일', inquiry.email],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="ctas">
          <a href={SITE.appUrl} className="btn btn-red" data-track="cta_click" data-loc="thanks">
            앱 둘러보기
          </a>
          <Link to="/" className="btn btn-white">
            홈으로
          </Link>
        </div>
        <p className="note">
          급한 문의는 카카오톡 채널{' '}
          <a href={SITE.kakaoUrl} target="_blank" rel="noopener">
            {SITE.kakaoId}
          </a>
          으로 보내 주세요.
        </p>
      </div>
    </Layout>
  )
}

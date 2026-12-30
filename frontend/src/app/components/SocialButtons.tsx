interface Props {
  onOauth: (provider: 'kakao' | 'google') => void
  onEmail: () => void
}

export default function SocialButtons({ onOauth, onEmail }: Props) {
  return (
    <div className="sbtns">
      <button className="sbtn kakao" onClick={() => onOauth('kakao')}>
        <img className="mk" src="/img/kakao.png" width="22" height="22" alt="" />
        카카오로 시작하기
      </button>
      <button className="sbtn google" onClick={() => onOauth('google')}>
        <img className="mk" src="/img/google.png" width="22" height="22" alt="" />
        구글로 시작하기
      </button>
      <button className="sbtn email" onClick={onEmail}>
        이메일로 가입하기
      </button>
    </div>
  )
}

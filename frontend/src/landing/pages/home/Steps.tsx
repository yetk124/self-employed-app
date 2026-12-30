import CountUp from '../../components/CountUp'
import InView from '../../components/InView'
import TapScene from '../../components/TapScene'

export default function Steps() {
  return (
    <ol className="steps">
      <li>
        <ReceiptScene />
        <b>영수증 찍어서 식자재 등록</b>
        <span>마트 영수증을 찍으면 품목·양·금액을 읽어서 1g당 가격까지 계산해요. 직접 입력해도 돼요.</span>
      </li>
      <li>
        <CostScene />
        <b>메뉴 레시피 입력</b>
        <span>1인분에 들어가는 재료와 양을 고르면 원가율과 채널별로 남는 돈이 바로 나와요.</span>
      </li>
      <li>
        <TapScene />
        <b>영업 후 판매 입력</b>
        <span>메뉴마다 + 버튼으로 판 개수만 톡톡 누르면 오늘 이익이 바로 올라가요.</span>
      </li>
    </ol>
  )
}

function ReceiptScene() {
  return (
    <InView className="scene sc-ocr" aria-hidden="true" loop>
      <div className="iphone">
        <span className="island" />
        <div className="scr">
          <img loading="lazy" decoding="async" src="/img/scenes/cam.webp" width={520} height={1125} alt="" />{' '}
          <span className="scanbar" />
          <span className="flash" />{' '}
          <img
            loading="lazy"
            decoding="async"
            className="after"
            src="/img/scenes/ocr.webp"
            width={520}
            height={1125}
            alt=""
          />
        </div>
      </div>
      <span className="say say-w tail-l pop p1">
        <b>양파 3kg</b> 6,900원 <em>✓</em>
      </span>{' '}
      <span className="say say-w tail-l pop p2">
        <b>대파 1kg</b> 3,200원 <em>✓</em>
      </span>{' '}
      <span className="say say-w tail-l pop p3">
        <b>앞다리 2kg</b> 25,800원 <em>✓</em>
      </span>{' '}
      <span className="say say-mint tail-l pop p4">1g당 단가 자동 계산</span>
    </InView>
  )
}

function CostScene() {
  return (
    <InView className="scene sc-cost" aria-hidden="true">
      <div className="costcard">
        <svg className="ring" viewBox="0 0 44 44">
          <circle className="bg" cx="22" cy="22" r="18" />
          <circle className="fg" cx="22" cy="22" r="18" pathLength="100" />
        </svg>
        <div>
          <small>김치찌개 원가율</small>
          <b className="num">
            <CountUp to={35.9} />%
          </b>
          <span className="sub">
            1개 팔면 <em className="num">5,770원</em> 남아요
          </span>
        </div>
      </div>
      <div className="dishwrap">
        <img loading="lazy" decoding="async" src="/img/scenes/jjigae.webp" width={880} height={660} alt="" />{' '}
        <span className="pin pk">
          <span className="say say-w tail-br">
            김치 200g <em>600원</em>
          </span>
        </span>{' '}
        <span className="pin pp">
          <span className="say say-w tail-bl">
            앞다리 100g <em>1,300원</em>
          </span>
        </span>{' '}
        <span className="pin pt">
          <span className="say say-w tail-t">
            두부 ½모 <em>750원</em>
          </span>
        </span>
      </div>
    </InView>
  )
}

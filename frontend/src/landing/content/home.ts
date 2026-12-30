/** 첫 화면에 반복해서 나오는 문구 */

export const USE_CASES = [
  {
    bizType: '한식',
    color: 'linear-gradient(180deg,#ff9a8f,#e2434a)',
    owner: '52세 한식당 사장님',
    detail: '테이블 8개 · 배민 운영',
    quote:
      '제육볶음이 제일 잘 팔려서 효자 메뉴인 줄 알았는데, 배달로 나가면 1,100원밖에 안 남더라고요. 배달 가격만 500원 올렸어요.',
    result: '배달 마진 +45%',
    feature: '하루 입력 1분',
  },
  {
    bizType: '카페',
    color: 'linear-gradient(180deg,#a9cfff,#5f97ec)',
    owner: '34세 1인 카페 사장님',
    detail: '테이크아웃 위주',
    quote:
      '우유값이 오를 때마다 라떼가 얼마나 남는지 몰라 불안했어요. 영수증만 찍으면 바뀐 원가가 바로 보여서 가격 정하기가 쉬워졌어요.',
    result: '원가 확인 시간 0분',
    feature: '영수증 인식',
  },
  {
    bizType: '분식',
    color: 'linear-gradient(180deg,#7fe2bb,#36b383)',
    owner: '45세 분식집 부부 사장님',
    detail: '홀 + 쿠팡이츠',
    quote:
      '둘이 번갈아 가게를 보니 매출 정리가 늘 밀렸어요. 마감 알림이 오면 각자 휴대폰으로 + 버튼만 누르니 다툴 일이 줄었어요.',
    result: '마감 정리 매일',
    feature: '정리 알림',
  },
]

export const FAQS = [
  {
    question: '정말 무료인가요?',
    answer:
      '네. 베타 기간에는 모든 기능을 무료로 쓸 수 있어요. 정식 출시 뒤에도 메뉴별 마진 계산 같은 기본 기능은 무료로 두고, POS·배달앱 자동 연동 같은 확장 기능만 유료로 준비하고 있어요.',
  },
  {
    question: '휴대폰을 잘 못 다뤄도 쓸 수 있나요?',
    answer:
      '영업이 끝나면 메뉴마다 + / − 버튼만 누르면 돼요. 한식당·카페·분식집 샘플 메뉴를 불러와 가격만 고치면 바로 시작할 수 있어서 처음 설정도 10분이면 충분해요.',
  },
  {
    question: '앱을 따로 설치해야 하나요?',
    answer:
      '설치 없이 인터넷 창에서 바로 쓸 수 있어요. 홈 화면에 추가하면 일반 앱처럼 아이콘으로 열리고, 영업 마감 시각에 정리 알림도 받을 수 있어요.',
  },
  {
    question: '배달앱 수수료는 어떻게 계산하나요?',
    answer:
      '홀·배달의민족·쿠팡이츠처럼 판매 채널마다 수수료율과 포장비 같은 개당 추가 비용을 직접 넣어요. 같은 메뉴라도 채널별로 실제로 남는 돈이 따로 계산돼요.',
  },
  {
    question: '입력한 매출 정보는 안전한가요?',
    answer:
      '카카오·구글·이메일로 가입하면 입력한 매출과 레시피가 사장님 계정에만 저장되고, 다른 사람은 볼 수 없어요. 휴대폰을 바꿔도 같은 계정으로 로그인하면 그대로 이어서 쓸 수 있어요. 자세한 내용은 개인정보처리방침에 적어 두었어요.',
  },
]

export const STICKER_ROWS = [
  {
    className: 'row',
    isPaleFirst: false,
    stickers: [
      { label: '김치찌개 +4,200원', color: 's-red' },
      { label: '원가율 32%', color: 's-off' },
      { label: '오늘 이익 확인', color: 's-ink' },
      { label: '배민 수수료 7.8%', color: 's-mint' },
    ],
  },
  {
    className: 'row r2',
    isPaleFirst: true,
    stickers: [
      { label: '영수증 자동 인식', color: 's-glass' },
      { label: '1분 입력 끝!', color: 's-yel' },
      { label: '제육볶음 마진 1등', color: 's-gold' },
      { label: '양파 +9%', color: 's-off' },
    ],
  },
  {
    className: 'row r3',
    isPaleFirst: false,
    stickers: [
      { label: '쿠팡이츠 실수령', color: 's-mint' },
      { label: '원가율 40% 경고', color: 's-red' },
      { label: '영업 마감 알림', color: 's-ink' },
      { label: '+ 판매 입력', color: 's-yel' },
    ],
  },
]

/** 슬롯머신 릴에 위에서부터 놓이는 문구. 마지막 이익 금액에서 멈춘다. */
export const REEL = [
  '정산 중…',
  '0원',
  '52,300원',
  '오늘 이익',
  '정산 중…',
  '184,500원',
  '오늘 이익',
  '메뉴 32개',
  '정산 중…',
  '0원',
  '52,300원',
  '오늘 이익',
  '정산 중…',
  '184,500원',
]

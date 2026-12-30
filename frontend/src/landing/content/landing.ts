/** 소개 페이지 첫 화면의 문구와 예시 숫자 */

export const FACTS = [
  { title: '하루 1분', detail: '+ 버튼으로 판매 입력' },
  { title: '베타 무료', detail: '모든 기능을 써볼 수 있어요' },
  { title: '설치 없이', detail: '가입 전에도 바로 시작' },
]

/** key 는 /img/biz 의 파일 이름 */
export const BIZ_TYPES = [
  { key: 'hansik', label: '한식' },
  { key: 'junsik', label: '중식' },
  { key: 'ilsik', label: '일식' },
  { key: 'yangsik', label: '양식' },
  { key: 'bunsik', label: '분식' },
  { key: 'cafe', label: '카페·디저트' },
  { key: 'fastfood', label: '패스트푸드' },
  { key: 'pub', label: '주점' },
  { key: 'asian', label: '아시아 음식' },
  { key: 'salad', label: '샐러드' },
  { key: 'dosirak', label: '도시락' },
  { key: 'etc', label: '기타' },
]

/** 앱의 예시 한식당 데이터에서 홀 1개를 팔 때의 재료비 */
export const MENU_MARGINS = [
  { name: '제육볶음', image: '/img/menu-jeyuk.webp', price: 11000, cost: 3950 },
  { name: '계란말이', image: '/img/menu-egg.webp', price: 7000, cost: 1122 },
  { name: '김치찌개', image: '/img/menu-kjj.webp', price: 9000, cost: 3332 },
  { name: '된장찌개', image: '/img/menu-djj.webp', price: 8000, cost: 3285 },
]

/** 앱의 예시 한식당이 한 달 동안 남긴 돈 */
export const SAMPLE_MONTHLY_PROFIT = 10740296

/** index.html 의 구조화 데이터와 같은 내용이어야 한다. */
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
    answer: '설치 없이 인터넷 창에서 바로 쓸 수 있어요. 홈 화면에 추가하면 일반 앱처럼 아이콘으로 열려요.',
  },
  {
    question: '입력한 매출 정보는 안전한가요?',
    answer:
      '카카오·구글·이메일로 가입하면 입력한 매출과 레시피가 사장님 계정에만 저장되고, 다른 사람은 볼 수 없어요. 휴대폰을 바꿔도 같은 계정으로 로그인하면 그대로 이어서 쓸 수 있어요. 자세한 내용은 개인정보처리방침에 적어 두었어요.',
  },
]

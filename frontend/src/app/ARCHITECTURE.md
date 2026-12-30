# domain 앱 프론트 구조

React 19 + TypeScript. 데이터는 기기(localStorage)에 저장하고, 로그인하면 서버와 동기화한다.

## 주소 (react-router, `/app` 아래)

| 주소                                    | 화면          | 파일                                          |
| --------------------------------------- | ------------- | --------------------------------------------- |
| `/app/`                                 | 홈            | `pages/Home.tsx` · `pages/home/*`             |
| `/app/metrics`                          | 지표          | `pages/Metrics.tsx` · `pages/metrics/*`       |
| `/app/ledger` (`?d=YYYY-MM-DD`)         | 장부          | `pages/Ledger.tsx` · `pages/ledger/*`         |
| `/app/manage` (`?tab=ing` · `?tab=fix`) | 관리          | `pages/Manage.tsx` · `pages/manage/*`         |
| `/app/settings`                         | 설정          | `pages/Settings.tsx` · `pages/settings/*`     |
| `/app/auth`                             | 로그인·가입   | `pages/AuthPage.tsx` · `pages/auth/*`         |
| `/app/onboarding`                       | 첫 설정 3단계 | `pages/Onboarding.tsx` · `pages/onboarding/*` |

`pages/` 바로 아래 파일이 주소 하나를 맡고, 그 화면에서만 쓰는 조각은 같은 이름의 폴더에 둔다.

아래에서 올라오는 시트는 주소가 없다. `useUi().open({ kind: 'menu', id })` 로 열고, 종류는 `state/ui.ts` 의 `Layer`,
종류별 컴포넌트는 `LayerSheet.tsx` 에 있다. 설정 화면의 시트만 `pages/settings/SettingSheet.tsx` 에서 직접 여닫는다.

## 폴더

```
src/app/
├─ main.tsx · App.tsx · LayerSheet.tsx   시작점, 라우터, 시트
├─ app.css · redesign.css                기본 스타일, 그 위에 덮는 화면 디자인
├─ api/
│  ├─ client.ts                          공통 fetch (토큰, X-Store-Id)
│  ├─ endpoints.ts                       영수증 API
│  ├─ sync.ts                            내려받기, 옮기기, 바뀐 것 올리기
│  ├─ changes.ts                         마지막 동기화 뒤 바뀐 것을 요청 목록으로 변환
│  ├─ storeMapper.ts                     서버 응답 ↔ 앱 데이터 변환
│  └─ serverId.ts                        기기 id ↔ 서버 id
├─ auth/                                 Supabase 로그인, 체험 모드 계정
├─ state/                                store(앱 데이터), ui·UiProvider(화면 상태), 공용 훅
├─ pages/ · sheets/ · components/        화면, 시트, 공용 컴포넌트
├─ lib/
│  ├─ calc.ts                            원가·마진·손익 계산
│  ├─ insights.ts                        알림, 거래 내역, 요일별 매출
│  ├─ receipt.ts                         영수증 글자 읽기, 식자재 매칭, 저장 전 계산
│  ├─ stores.ts · seed.ts · sample.ts    여러 가게, 업종 템플릿, 예시 데이터
│  └─ date · format · storage · image …  공용 함수
├─ data/                                 업종 템플릿, 약관
└─ types/                                앱 데이터(index.ts), 서버 데이터(api.ts)
```

## 데이터 흐름

- 화면은 `useStore()` 로 읽고 `store.update((draft) => …)` 로 고친다. 고치면 저장하고 다시 그린다.
- 로그인하면 `api/sync.ts` 가 서버 가게와 연결한다.
  - 서버에 가게가 있으면 `GET /state` 로 내려받아 기기 데이터를 바꾼다.
  - 없으면 기기에서 쓰던 가게를 `POST /import` 로 옮긴다. 온보딩 전이면 온보딩이 끝날 때 옮긴다.
  - 그 뒤로는 바뀐 것을 0.7초 모았다가 마지막 동기화 상태(`domain.syncBase`)와 비교해 달라진 것만 보낸다.
    실패하면 15초 뒤 다시 시도한다.
  - 영수증은 서버가 저장하고(`POST /receipts/confirm`) 바로 다시 내려받는다.
- 서버에서 받은 데이터의 기기 id 는 `g12`(식자재), `m3`(메뉴), `f7`(고정비) 모양이고, 짝은 `domain.idmap` 에 둔다.
- 단가·판매가·레시피는 날짜별 이력(`hist`)으로 남겨, 장부와 지표를 그 날짜의 값으로 계산한다.

`AppState` 의 필드 이름(`ings`, `adj`, `hist` …)은 사용자 기기에 저장된 데이터와 같아서 바꾸면 기존 기록을 읽지 못한다.
바꿔야 하면 `state/migrate.ts` 에 변환을 추가한다.

## 환경변수 (`frontend/.env`)

`VITE_SUPABASE_URL` · `VITE_SUPABASE_ANON_KEY` (없으면 로그인 체험 모드) · `VITE_API_BASE` (없으면 영수증 사진 인식 꺼짐) · `VITE_GA4_ID`

## 예시 데이터로 보기

개발 모드에서 http://localhost:5173/app/?sample 을 열거나, 설정 → 데이터 → 예시 데이터 넣기를 누른다. 서버와 연결되지 않은 상태에서만 된다.

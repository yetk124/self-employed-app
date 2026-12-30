# frontend

domain 소개 페이지와 앱(PWA). React 19 + TypeScript + Vite, 스타일은 일반 CSS.

| 주소                                         | 내용                              | 시작 파일                             |
| -------------------------------------------- | --------------------------------- | ------------------------------------- |
| `/` `/contact` `/thanks` `/terms` `/privacy` | 소개 랜딩 (PC 꽉 찬 화면)         | `index.html` → `src/landing/main.tsx` |
| `/app/`                                      | domain 앱 (PC에서는 가운데 480px) | `app/index.html` → `src/app/main.tsx` |

## 실행

```bash
npm install
cp .env.example .env   # 비워 두면 체험 모드로 동작
npm run dev            # http://localhost:5173  /  http://localhost:5173/app/
```

| 명령              | 하는 일                           |
| ----------------- | --------------------------------- |
| `npm run dev`     | 개발 서버                         |
| `npm run build`   | 타입 검사 + 배포용 빌드 (`dist/`) |
| `npm run preview` | 빌드 결과 미리보기                |
| `npm run lint`    | ESLint                            |
| `npm run test`    | 계산·동기화 테스트 (vitest)       |
| `npm run format`  | Prettier 정리                     |

## 폴더

```
src/
  app/               앱. 자세한 구조는 src/app/ARCHITECTURE.md
  landing/
    Layout.tsx       머리글·바닥글, 스크롤, 클릭 기록
    inquiry.ts       문의 보내기
    pages/           주소별 화면. 첫 화면의 구역은 pages/home
    components/      장면 모션(InView, TapScene, CountUp), 약관 화면, 현재 위치
    content/         첫 화면 문구, 약관·개인정보처리방침 본문
  shared/            둘이 같이 쓰는 설정(config), GA4, 토스트
public/
  img/ · icons/      로고, 마스코트, 메뉴 임시 사진, 앱 아이콘
```

## 바꿔야 할 임시 값

- `.env`: Supabase URL·anon 키, FastAPI 주소, GA4 ID
- `src/shared/config.ts` 의 `SITE`: 도메인, 이메일, 카카오톡 채널, 인스타그램 (지금은 임시)
- `index.html`: 공유 미리보기(og) 주소
- `public/img/menu-*.webp`: 메뉴 임시 사진 → 실제 사진

## 배포 (Vercel)

Root Directory를 `frontend`로 두고 Framework는 Vite. `vercel.json` 이 `/app/*` 는 앱으로, 나머지는 소개 페이지로 보낸다.
환경 변수는 Vercel 프로젝트 설정에 `.env` 와 같은 이름으로 넣는다.

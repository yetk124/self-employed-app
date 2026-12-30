import type { ReactNode, SVGProps } from 'react'

type Def = { sw?: number; fill?: boolean; cap?: boolean; join?: boolean; d: ReactNode }

/** 앱 아이콘 (프로토타입 SVG 그대로) */
const I: Record<string, Def> = {
  plus: { sw: 2, d: <path d="M12 5v14M5 12h14" /> },
  l: { sw: 2, d: <path d="M15 5l-7 7 7 7" /> },
  r: { sw: 2, d: <path d="M9 5l7 7-7 7" /> },
  x: { sw: 2, d: <path d="M6 6l12 12M18 6L6 18" /> },
  cam: {
    sw: 1.7,
    d: (
      <>
        <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
        <circle cx="12" cy="13" r="3.5" />
      </>
    ),
  },
  photo: {
    sw: 1.7,
    join: true,
    d: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="2.5" />
        <path d="M4 16l4.5-4 3.5 3 3-2.5 5 4" />
        <circle cx="15" cy="9.5" r="1.3" />
      </>
    ),
  },
  receipt: {
    sw: 1.7,
    d: (
      <>
        <path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </>
    ),
  },
  /** 영수증 스캔: 네 모서리 틀 + 영수증 */
  scan: {
    sw: 1.7,
    cap: true,
    join: true,
    d: (
      <>
        <path d="M3 7.5V5a2 2 0 0 1 2-2h2.5M16.5 3H19a2 2 0 0 1 2 2v2.5M21 16.5V19a2 2 0 0 1-2 2h-2.5M7.5 21H5a2 2 0 0 1-2-2v-2.5" />
        <path d="M8 6.5h8v11l-1.33-1-1.34 1-1.33-1-1.33 1-1.34-1L8 17.5z" />
        <path d="M10.5 10h3M10.5 13h2" />
      </>
    ),
  },
  box: {
    sw: 1.7,
    d: (
      <>
        <path d="M4 8l8-4 8 4v8l-8 4-8-4z" />
        <path d="M4 8l8 4 8-4M12 12v8" />
      </>
    ),
  },
  gear: {
    sw: 1.7,
    join: true,
    d: (
      <>
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  /** 지금 보는 탭: 속이 찬 모양 */
  homeF: {
    fill: true,
    d: (
      <path d="M11 3.8a1.6 1.6 0 0 1 2 0l7 5.6c.4.3.6.8.6 1.3V19a2 2 0 0 1-2 2H15v-5.2a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1V21H5.4a2 2 0 0 1-2-2v-8.3c0-.5.2-1 .6-1.3z" />
    ),
  },
  bookF: {
    fill: true,
    d: (
      <path
        fillRule="evenodd"
        d="M7.5 3.5H17a2.5 2.5 0 0 1 2.5 2.5v13.5a1 1 0 0 1-1 1H7.5a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3zM9 7.6a.9.9 0 0 0 0 1.8h6a.9.9 0 0 0 0-1.8zM9 11a.9.9 0 0 0 0 1.8h3.5a.9.9 0 0 0 0-1.8zM7.5 16a1.350 1.350 0 0 0 0 2.7h10.2V16z"
      />
    ),
  },
  manageF: {
    fill: true,
    d: (
      <path
        fillRule="evenodd"
        d="M9.5 2h5A1.5 1.5 0 0 1 16 3.5h.8A2.7 2.7 0 0 1 19.5 6.2v12.6a2.7 2.7 0 0 1-2.7 2.7H7.2a2.7 2.7 0 0 1-2.7-2.7V6.2a2.7 2.7 0 0 1 2.7-2.7H8A1.5 1.5 0 0 1 9.5 2zM9 9.1a.9.9 0 0 0 0 1.8h6a.9.9 0 0 0 0-1.8zM9 13.1a.9.9 0 0 0 0 1.8h6a.9.9 0 0 0 0-1.8zM9 17.1a.9.9 0 0 0 0 1.8h3a.9.9 0 0 0 0-1.8z"
      />
    ),
  },
  gearF: {
    fill: true,
    d: (
      <path
        fillRule="evenodd"
        d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z"
      />
    ),
  },
  /** 고정비 종류 */
  bolt: { sw: 1.8, join: true, d: <path d="M13 3L5 13.5h6L10 21l8-10.5h-6z" /> },
  person: {
    sw: 1.8,
    cap: true,
    d: (
      <>
        <circle cx="12" cy="8" r="3.8" />
        <path d="M4.5 20c.8-3.8 3.7-5.7 7.5-5.7s6.7 1.9 7.5 5.7" />
      </>
    ),
  },
  book: {
    sw: 1.7,
    join: true,
    d: (
      <>
        <path d="M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z" />
        <path d="M5 17a3 3 0 0 1 3-3h10.5M9 8.5h6M9 11h4" />
      </>
    ),
  },
  manage: {
    sw: 1.7,
    join: true,
    d: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2.5" />
        <path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3" />
      </>
    ),
  },
  home: {
    sw: 1.7,
    join: true,
    d: (
      <>
        <path d="M4 11l8-6.5 8 6.5" />
        <path d="M6 9.5V20h12V9.5" />
        <path d="M10 20v-5h4v5" />
      </>
    ),
  },
  bell: {
    sw: 1.8,
    join: true,
    d: (
      <>
        <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </>
    ),
  },
  bars: {
    fill: true,
    d: (
      <>
        <rect x="4" y="12" width="3.6" height="8" rx="1.2" />
        <rect x="10.2" y="7" width="3.6" height="13" rx="1.2" />
        <rect x="16.4" y="3.5" width="3.6" height="16.5" rx="1.2" />
      </>
    ),
  },
  spark: {
    fill: true,
    d: (
      <>
        <path d="M10 3l1.6 4.9L16.5 9.5l-4.9 1.6L10 16l-1.6-4.9L3.5 9.5l4.9-1.6z" />
        <path d="M18 13l.8 2.2 2.2.8-2.2.8L18 19l-.8-2.2-2.2-.8 2.2-.8z" />
      </>
    ),
  },
  doc: {
    sw: 1.8,
    join: true,
    d: (
      <>
        <path d="M6 3h8l4 4v14H6z" />
        <path d="M14 3v4h4M9 12h6M9 16h6" />
      </>
    ),
  },
  bag: {
    sw: 1.9,
    join: true,
    d: (
      <>
        <path d="M5 8h14l-1 12H6z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </>
    ),
  },
  cart: {
    sw: 1.9,
    join: true,
    d: (
      <>
        <path d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
        <path d="M4 8l2-4h12l2 4M9 12h6" />
      </>
    ),
  },
  /** 고정비: 카드·고지서 */
  bill: {
    sw: 1.8,
    cap: true,
    join: true,
    d: (
      <>
        <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
        <path d="M3.5 10h17M7 14.5h4" />
      </>
    ),
  },
  bulb: {
    sw: 1.9,
    cap: true,
    join: true,
    d: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />,
  },
  chev: { sw: 2.2, cap: true, join: true, d: <path d="M9 6l6 6-6 6" /> },
  coin: {
    sw: 1.8,
    d: (
      <>
        <ellipse cx="9" cy="7" rx="5.5" ry="2.5" />
        <path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V7" />
        <ellipse cx="15" cy="13" rx="5.5" ry="2.5" />
        <path d="M9.5 13v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4" />
      </>
    ),
  },
  pie: {
    sw: 2,
    d: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 4v8l6 5" />
      </>
    ),
  },
  chart: {
    sw: 1.8,
    cap: true,
    join: true,
    d: (
      <>
        <path d="M4 4v15.5h16" />
        <path d="M8 15l3.5-4 3 2.5L19 8" />
      </>
    ),
  },
  text: {
    sw: 1.8,
    cap: true,
    d: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 9h8M12 9v7" />
      </>
    ),
  },
  check: { sw: 2.6, cap: true, join: true, d: <path d="M5 12.5l4.5 4.5L19 7.5" /> },
  chevThin: { sw: 2, d: <path d="M9 6l6 6-6 6" /> },
  search: {
    sw: 1.8,
    cap: true,
    d: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M20 20l-4.2-4.2" />
      </>
    ),
  },
  down: { sw: 2, cap: true, join: true, d: <path d="M6 9l6 6 6-6" /> },
}

export type IconName = keyof typeof I

export default function Icon({ name, ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const x = I[name]
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill={x.fill ? 'currentColor' : 'none'}
      stroke={x.fill ? undefined : 'currentColor'}
      strokeWidth={x.sw}
      strokeLinecap={x.cap ? 'round' : undefined}
      strokeLinejoin={x.join ? 'round' : undefined}
      {...rest}
    >
      {x.d}
    </svg>
  )
}

/** 증감 화살표 (▲▼ 대신) */
export function Arrow({ up }: { up: boolean }) {
  return (
    <svg
      className="arw"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={up ? 'M6 9.5v-7M3 5.5l3-3 3 3' : 'M6 2.5v7M3 6.5l3 3 3-3'} />
    </svg>
  )
}

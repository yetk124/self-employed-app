import type { ReactNode } from 'react'

const CORAL = '#ec5a5f'
const LIGHT_CORAL = '#ffb8b4'
const YELLOW = '#ffc94d'

const ICONS = {
  receipt: (
    <>
      <path
        d="M7 4.5a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 23 4.5V26l-2.7-1.8L17.7 26 15 24.2 12.3 26l-2.6-1.8L7 26z"
        fill={LIGHT_CORAL}
      />
      <path d="M11 9h8M11 13h8M11 17h4" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <circle cx="23" cy="22.5" r="6.5" fill={CORAL} />
      <path d="M23 19.5v6M20 22.5h6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  bowl: (
    <>
      <path
        d="M12 4.5c-1.5 1.5 1.5 2.5 0 4.5M17 3.5c-1.5 1.5 1.5 3 0 5"
        stroke={YELLOW}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M6 16a10 7 0 0 1 20 0z" fill={LIGHT_CORAL} />
      <path d="M4 15.5h24a12 12 0 0 1-7.5 11.1V28h-9v-1.4A12 12 0 0 1 4 15.5z" fill={CORAL} />
    </>
  ),
  wallet: (
    <>
      <path d="M6 9l15-4.5a1.5 1.5 0 0 1 2 1.4V10H6z" fill={LIGHT_CORAL} />
      <rect x="4" y="9" width="24" height="18" rx="4" fill={CORAL} />
      <path d="M20 15h8v6h-8a3 3 0 0 1 0-6z" fill="#fff" />
      <circle cx="21" cy="18" r="1.7" fill={YELLOW} />
    </>
  ),
  chart: (
    <>
      <rect x="4" y="17" width="6.5" height="11" rx="2" fill={LIGHT_CORAL} />
      <rect x="12.7" y="11" width="6.5" height="17" rx="2" fill={YELLOW} />
      <rect x="21.5" y="4" width="6.5" height="24" rx="2" fill={CORAL} />
    </>
  ),
} satisfies Record<string, ReactNode>

export type QuickIconName = keyof typeof ICONS

/** 홈 바로가기에 쓰는 색이 있는 아이콘 */
export default function QuickIcon({ name }: { name: QuickIconName }) {
  return (
    <svg width="38" height="38" viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
      {ICONS[name]}
    </svg>
  )
}

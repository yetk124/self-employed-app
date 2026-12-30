import type { ReactNode, SVGProps } from 'react'

interface IconDef {
  strokeWidth?: number
  filled?: boolean
  roundCap?: boolean
  roundJoin?: boolean
  path: ReactNode
}

const ICONS = {
  plus: { strokeWidth: 2, path: <path d="M12 5v14M5 12h14" /> },
  left: { strokeWidth: 2, path: <path d="M15 5l-7 7 7 7" /> },
  right: { strokeWidth: 2, path: <path d="M9 5l7 7-7 7" /> },
  close: { strokeWidth: 2, path: <path d="M6 6l12 12M18 6L6 18" /> },
  camera: {
    strokeWidth: 1.7,
    path: (
      <>
        <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
        <circle cx="12" cy="13" r="3.5" />
      </>
    ),
  },
  photo: {
    strokeWidth: 1.7,
    roundJoin: true,
    path: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="2.5" />
        <path d="M4 16l4.5-4 3.5 3 3-2.5 5 4" />
        <circle cx="15" cy="9.5" r="1.3" />
      </>
    ),
  },
  receipt: {
    strokeWidth: 1.7,
    path: (
      <>
        <path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </>
    ),
  },
  scan: {
    strokeWidth: 1.7,
    roundCap: true,
    roundJoin: true,
    path: (
      <>
        <path d="M3 7.5V5a2 2 0 0 1 2-2h2.5M16.5 3H19a2 2 0 0 1 2 2v2.5M21 16.5V19a2 2 0 0 1-2 2h-2.5M7.5 21H5a2 2 0 0 1-2-2v-2.5" />
        <path d="M8 6.5h8v11l-1.33-1-1.34 1-1.33-1-1.33 1-1.34-1L8 17.5z" />
        <path d="M10.5 10h3M10.5 13h2" />
      </>
    ),
  },
  gear: {
    strokeWidth: 1.7,
    roundJoin: true,
    path: (
      <>
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  homeFilled: {
    filled: true,
    path: (
      <path d="M11 3.8a1.6 1.6 0 0 1 2 0l7 5.6c.4.3.6.8.6 1.3V19a2 2 0 0 1-2 2H15v-5.2a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1V21H5.4a2 2 0 0 1-2-2v-8.3c0-.5.2-1 .6-1.3z" />
    ),
  },
  bookFilled: {
    filled: true,
    path: (
      <path
        fillRule="evenodd"
        d="M7.5 3.5H17a2.5 2.5 0 0 1 2.5 2.5v13.5a1 1 0 0 1-1 1H7.5a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3zM9 7.6a.9.9 0 0 0 0 1.8h6a.9.9 0 0 0 0-1.8zM9 11a.9.9 0 0 0 0 1.8h3.5a.9.9 0 0 0 0-1.8zM7.5 16a1.350 1.350 0 0 0 0 2.7h10.2V16z"
      />
    ),
  },
  manageFilled: {
    filled: true,
    path: (
      <path
        fillRule="evenodd"
        d="M9.5 2h5A1.5 1.5 0 0 1 16 3.5h.8A2.7 2.7 0 0 1 19.5 6.2v12.6a2.7 2.7 0 0 1-2.7 2.7H7.2a2.7 2.7 0 0 1-2.7-2.7V6.2a2.7 2.7 0 0 1 2.7-2.7H8A1.5 1.5 0 0 1 9.5 2zM9 9.1a.9.9 0 0 0 0 1.8h6a.9.9 0 0 0 0-1.8zM9 13.1a.9.9 0 0 0 0 1.8h6a.9.9 0 0 0 0-1.8zM9 17.1a.9.9 0 0 0 0 1.8h3a.9.9 0 0 0 0-1.8z"
      />
    ),
  },
  gearFilled: {
    filled: true,
    path: (
      <path
        fillRule="evenodd"
        d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z"
      />
    ),
  },
  bolt: { strokeWidth: 1.8, roundJoin: true, path: <path d="M13 3L5 13.5h6L10 21l8-10.5h-6z" /> },
  person: {
    strokeWidth: 1.8,
    roundCap: true,
    path: (
      <>
        <circle cx="12" cy="8" r="3.8" />
        <path d="M4.5 20c.8-3.8 3.7-5.7 7.5-5.7s6.7 1.9 7.5 5.7" />
      </>
    ),
  },
  book: {
    strokeWidth: 1.7,
    roundJoin: true,
    path: (
      <>
        <path d="M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z" />
        <path d="M5 17a3 3 0 0 1 3-3h10.5M9 8.5h6M9 11h4" />
      </>
    ),
  },
  manage: {
    strokeWidth: 1.7,
    roundJoin: true,
    path: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2.5" />
        <path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3" />
      </>
    ),
  },
  home: {
    strokeWidth: 1.7,
    roundJoin: true,
    path: (
      <>
        <path d="M4 11l8-6.5 8 6.5" />
        <path d="M6 9.5V20h12V9.5" />
        <path d="M10 20v-5h4v5" />
      </>
    ),
  },
  bell: {
    strokeWidth: 1.8,
    roundJoin: true,
    path: (
      <>
        <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </>
    ),
  },
  bag: {
    strokeWidth: 1.9,
    roundJoin: true,
    path: (
      <>
        <path d="M5 8h14l-1 12H6z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </>
    ),
  },
  cart: {
    strokeWidth: 1.9,
    roundJoin: true,
    path: (
      <>
        <path d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
        <path d="M4 8l2-4h12l2 4M9 12h6" />
      </>
    ),
  },
  bill: {
    strokeWidth: 1.8,
    roundCap: true,
    roundJoin: true,
    path: (
      <>
        <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
        <path d="M3.5 10h17M7 14.5h4" />
      </>
    ),
  },
  bulb: {
    strokeWidth: 1.9,
    roundCap: true,
    roundJoin: true,
    path: (
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />
    ),
  },
  chevron: { strokeWidth: 2.2, roundCap: true, roundJoin: true, path: <path d="M9 6l6 6-6 6" /> },
  text: {
    strokeWidth: 1.8,
    roundCap: true,
    path: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 9h8M12 9v7" />
      </>
    ),
  },
  check: { strokeWidth: 2.6, roundCap: true, roundJoin: true, path: <path d="M5 12.5l4.5 4.5L19 7.5" /> },
  chevronThin: { strokeWidth: 2, path: <path d="M9 6l6 6-6 6" /> },
  search: {
    strokeWidth: 1.8,
    roundCap: true,
    path: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M20 20l-4.2-4.2" />
      </>
    ),
  },
  chevronDown: { strokeWidth: 2, roundCap: true, roundJoin: true, path: <path d="M6 9l6 6 6-6" /> },
} satisfies Record<string, IconDef>

export type IconName = keyof typeof ICONS

export default function Icon({ name, ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const { strokeWidth, filled, roundCap, roundJoin, path }: IconDef = ICONS[name]
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? undefined : 'currentColor'}
      strokeWidth={strokeWidth}
      strokeLinecap={roundCap ? 'round' : undefined}
      strokeLinejoin={roundJoin ? 'round' : undefined}
      {...rest}
    >
      {path}
    </svg>
  )
}

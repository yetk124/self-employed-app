import type { ReactNode } from 'react'

export default function FieldError({ children }: { children: ReactNode }) {
  return <small className="ferr bad">{children}</small>
}

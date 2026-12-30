import type { ReactNode } from 'react'

export default function PageHeader({ title, right }: { title: ReactNode; right?: ReactNode }) {
  return (
    <header className="rd-top">
      <h1 className="rd-h1">{title}</h1>
      {right}
    </header>
  )
}

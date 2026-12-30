import { Link } from 'react-router'

interface Props {
  parents?: { label: string; to: string }[]
  current: string
}

export default function Breadcrumb({ parents = [], current }: Props) {
  return (
    <ol>
      {[{ label: '홈', to: '/' }, ...parents].map(({ label, to }) => (
        <li key={to}>
          <Link to={to}>{label}</Link>
        </li>
      ))}
      <li>
        <span aria-current="page">{current}</span>
      </li>
    </ol>
  )
}

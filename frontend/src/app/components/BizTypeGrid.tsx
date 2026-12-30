import { BIZ_TYPES } from '../data/templates'
import { classNames } from '../lib/classNames'
import type { BizKey } from '../types'

interface Props {
  selected: BizKey | null
  onSelect: (bizType: BizKey) => void
  compact?: boolean
}

export default function BizTypeGrid({ selected, onSelect, compact }: Props) {
  return (
    <div className={classNames('bizg', compact && 'sm')} role="radiogroup" aria-label="업종">
      {BIZ_TYPES.map(({ key, label, examples }) => (
        <button key={key} className="biz-c" role="radio" aria-checked={selected === key} onClick={() => onSelect(key)}>
          <span className="biz-i">
            <img src={`/img/biz/${key}.webp`} width="256" height="256" alt="" loading="lazy" decoding="async" />
          </span>
          <b>{label}</b>
          {!compact && <small>{examples.join('·')}</small>}
        </button>
      ))}
    </div>
  )
}

import Icon from '../../components/Icon'

interface Props {
  label: string
  description?: string
  value?: string
  onClick: () => void
}

export default function SettingRow({ label, description, value, onClick }: Props) {
  return (
    <button className="rd-srow act" onClick={onClick}>
      <span>
        {label}
        {description && <small>{description}</small>}
      </span>
      {value !== undefined && <span className="rd-sval num">{value}</span>}
      <Icon name="chevron" />
    </button>
  )
}

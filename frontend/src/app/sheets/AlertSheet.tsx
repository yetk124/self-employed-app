import Icon from '../components/Icon'
import Sheet from '../components/Sheet'
import { listAlerts, type AlertAction } from '../lib/insights'
import { useStore } from '../state/store'
import { useUi } from '../state/ui'

export default function AlertSheet() {
  const alerts = listAlerts(useStore())
  const { go, openTodaySales } = useUi()
  const run = (action: AlertAction) => ('go' in action ? go(action.go) : openTodaySales())

  return (
    <Sheet title="알림">
      {alerts.length ? (
        <ul className="list">
          {alerts.map(({ title, detail, action }) => (
            <li key={title}>
              <button className="li" onClick={() => run(action)}>
                <span className="tx-i tx-sale">
                  <Icon name="bell" />
                </span>
                <div className="grow">
                  <div className="t">{title}</div>
                  <div className="s">{detail}</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint" style={{ margin: '8px 0 16px' }}>
          지금은 확인할 알림이 없어요.
        </p>
      )}
    </Sheet>
  )
}

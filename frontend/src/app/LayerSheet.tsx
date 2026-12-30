import AlertSheet from './sheets/AlertSheet'
import DaySheet from './sheets/DaySheet'
import DocSheet from './sheets/DocSheet'
import FixedCostSheet from './sheets/FixedCostSheet'
import IngredientSheet from './sheets/IngredientSheet'
import LoginPromptSheet from './sheets/LoginPromptSheet'
import MenuSheet from './sheets/MenuSheet'
import ReceiptDetailSheet from './sheets/ReceiptDetailSheet'
import SalesSheet from './sheets/SalesSheet'
import TransactionsSheet from './sheets/TransactionsSheet'
import ReceiptGuide from './sheets/receipt/ReceiptGuide'
import ReceiptSheet from './sheets/receipt/ReceiptSheet'
import { useUi } from './state/ui'

/** useUi().open() 으로 연 시트를 그린다. */
export default function LayerSheet() {
  const { layer } = useUi()
  switch (layer?.kind) {
    case 'sales':
      return <SalesSheet />
    case 'day':
      return <DaySheet key={layer.date} date={layer.date} />
    case 'alerts':
      return <AlertSheet />
    case 'transactions':
      return <TransactionsSheet year={layer.year} month={layer.month} />
    case 'menu':
      return <MenuSheet key={layer.id ?? 'new'} id={layer.id} />
    case 'ingredient':
      return <IngredientSheet key={layer.id ?? 'new'} id={layer.id} />
    case 'fixedCost':
      return <FixedCostSheet key={layer.id ?? 'new'} id={layer.id} />
    case 'receiptGuide':
      return <ReceiptGuide />
    case 'receipt':
      return <ReceiptSheet />
    case 'receiptDetail':
      return <ReceiptDetailSheet id={layer.id} />
    case 'loginPrompt':
      return <LoginPromptSheet />
    case 'doc':
      return <DocSheet doc={layer.doc} />
    default:
      return null
  }
}

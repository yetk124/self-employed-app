import Sheet from '../components/Sheet'
import TransactionList from '../components/TransactionList'
import { listTransactions } from '../lib/insights'
import { useStore } from '../state/store'

export default function TransactionsSheet({ year, month }: { year: number; month: number }) {
  const transactions = listTransactions(useStore(), year, month)
  return (
    <Sheet title={`${month + 1}월 거래 내역`}>
      {transactions.length ? (
        <TransactionList transactions={transactions} className="rd-tx rd-list" />
      ) : (
        <p className="hint">이 달의 거래가 없어요.</p>
      )}
    </Sheet>
  )
}

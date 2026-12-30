import type { Transaction } from '../lib/insights'
import TransactionRow from './TransactionRow'

export default function TransactionList({
  transactions,
  className = 'rd-tx',
}: {
  transactions: Transaction[]
  className?: string
}) {
  return (
    <div className={className}>
      {transactions.map((transaction) => (
        <TransactionRow key={transaction.kind + (transaction.id ?? transaction.date)} transaction={transaction} />
      ))}
    </div>
  )
}

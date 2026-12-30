import Sheet from '../components/Sheet'
import { DOCS, type DocKey } from '../data/docs'

export default function DocSheet({ doc }: { doc: DocKey }) {
  const { title, body } = DOCS[doc]
  return (
    <Sheet title={title}>
      <p className="doc">{body}</p>
    </Sheet>
  )
}

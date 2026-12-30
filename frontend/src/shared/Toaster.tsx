import { useEffect, useState } from 'react'
import { onToast } from './toast'

export default function Toaster() {
  const [message, setMessage] = useState<string | null>(null)
  useEffect(() => onToast(setMessage), [])
  if (!message) return null
  return (
    <div className="toast" role="status" key={message}>
      {message}
    </div>
  )
}

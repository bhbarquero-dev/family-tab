import { useEffect, useState } from 'react'
import { t } from '../strings'

/** Franja fija mientras no hay internet (es un estado, no un aviso). */
export function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  if (online) return null
  return (
    <div className="bg-neutral-700 px-4 py-2 text-center text-[15px] font-semibold text-white" role="status">
      {t.offline}
    </div>
  )
}

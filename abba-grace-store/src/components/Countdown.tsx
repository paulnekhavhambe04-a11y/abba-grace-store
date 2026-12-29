import { useEffect, useState } from 'react'

export default function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const left = Math.floor((new Date(to).getTime() - now) / 1000)
  if (left <= 0) return <p className="mt-3 text-sm font-medium text-royal-700">Releasing very soon</p>
  const parts: [number, string][] = [[Math.floor(left / 86400), 'days'], [Math.floor(left / 3600) % 24, 'hours'], [Math.floor(left / 60) % 60, 'min'], [left % 60, 'sec']]
  return (
    <div className="mt-3 flex gap-2" role="timer" aria-label={`Releases in ${parts[0][0]} days and ${parts[1][0]} hours`}>
      {parts.map(([n, label]) => <span key={label} className="min-w-14 rounded-lg bg-royal-800 text-white text-center px-2 py-1"><b className="block text-lg tabular-nums">{n}</b><span className="text-xs text-gold-300">{label}</span></span>)}
    </div>
  )
}

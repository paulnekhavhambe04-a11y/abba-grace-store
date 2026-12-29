import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { VERSES } from '../data/verses'

export default function DailyVerse() {
  const [copied, setCopied] = useState(false)
  // Day number by the reader's own calendar, so the verse changes at their midnight.
  const d = new Date()
  const [ref, text] = VERSES[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % VERSES.length]
  const message = `“${text}” ${ref} (KJV)\n${window.location.origin}`
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: message })
      else { await navigator.clipboard.writeText(message); setCopied(true) }
    } catch { /* reader closed the share menu */ }
  }
  return (
    <section className="mx-auto max-w-3xl px-4 mt-12">
      <div className="bg-white rounded-2xl border border-gold-500/50 p-6 text-center">
        <h2 className="font-display text-2xl text-royal-800">Verse of the day</h2>
        <blockquote className="mt-3 font-display text-lg text-royal-700">“{text}”</blockquote>
        <p className="mt-2 text-sm text-royal-500">{ref} (KJV)</p>
        <button onClick={share} className="mt-4 inline-flex items-center gap-2 rounded-full bg-royal-700 hover:bg-royal-600 text-white px-6 py-2 text-sm"><Share2 size={16} /> {copied ? 'Verse copied' : 'Share verse'}</button>
      </div>
    </section>
  )
}

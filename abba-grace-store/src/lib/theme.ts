// The site colour follows the newest cover in the 'covers' bucket.
// Each shade keeps the brightness of the original purple, so text stays readable in any colour.
import { supabase } from './supabase'
import { coverUrlFor } from '../data/books'

const BASE: Record<number, string> = { 50:'#f6f2fb',100:'#ebe2f6',200:'#d4c2ec',300:'#b496dc',400:'#8f65c6',500:'#6f3fae',600:'#5a2d92',700:'#47227a',800:'#341a5a',900:'#22103d' }
const KEY = 'ag-theme'
type RGB = [number, number, number]
type Theme = Record<string, string> // shade -> "r g b"

const hexToRgb = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB

const luminance = (c: RGB) => {
  const [r, g, b] = c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const hslToRgb = (h: number, s: number, l: number): RGB => {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))) }
  return [f(0), f(8), f(4)]
}

/** Main colour of the cover: the most common strong hue. Black/white covers give a near-grey. */
export function mainColour(px: Uint8ClampedArray): { h: number; s: number } {
  const bins = Array.from({ length: 24 }, () => ({ weight: 0, x: 0, y: 0, s: 0 }))
  let total = 0
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue
    total++
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2
    if (d < 0.08 || l < 0.08 || l > 0.92) continue
    const h = ((max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360
    const bin = bins[Math.floor(h / 15) % 24]
    bin.weight += d; bin.x += Math.cos(h * Math.PI / 180) * d; bin.y += Math.sin(h * Math.PI / 180) * d
    bin.s += (d / (1 - Math.abs(2 * l - 1))) * d
  }
  const best = bins.reduce((a, b) => (b.weight > a.weight ? b : a))
  if (!total || best.weight / total < 0.01) return { h: 220, s: 0.08 }
  return { h: (Math.atan2(best.y, best.x) * 180 / Math.PI + 360) % 360, s: Math.min(0.75, Math.max(0.35, best.s / best.weight)) }
}

export function buildTheme({ h, s }: { h: number; s: number }): Theme {
  return Object.fromEntries(Object.entries(BASE).map(([shade, hex]) => {
    const target = luminance(hexToRgb(hex))
    let lo = 0, hi = 1
    for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (luminance(hslToRgb(h, s, mid)) < target) lo = mid; else hi = mid }
    return [shade, hslToRgb(h, s, (lo + hi) / 2).join(' ')]
  }))
}

function apply(theme: Theme | null) {
  const root = document.documentElement
  for (const shade of Object.keys(BASE)) {
    if (theme?.[shade]) root.style.setProperty(`--royal-${shade}`, theme[shade])
    else root.style.removeProperty(`--royal-${shade}`) // back to the original purple
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme?.['700'] ? `rgb(${theme['700'].split(' ').join(',')})` : BASE[700])
}

/** Use the last colour straight away, so the loading screen starts in it. */
export function applySavedTheme() {
  try { apply(JSON.parse(localStorage.getItem(KEY) ?? 'null')) } catch { /* storage blocked: keep purple */ }
}

let latest = 0

export async function refreshTheme() {
  const run = ++latest
  try {
    const { data, error } = await supabase.storage.from('covers').list('', { limit: 10, sortBy: { column: 'created_at', order: 'desc' } })
    if (error) throw error
    const file = data?.find(f => /\.(jpe?g|png|webp)$/i.test(f.name))
    let theme: Theme | null = null
    if (file) {
      // "?theme" keeps this request apart from the cached copy used by <img> tags.
      const res = await fetch(`${coverUrlFor(file.name)}?theme`)
      if (!res.ok) throw new Error('Cover not reachable')
      const bitmap = await createImageBitmap(await res.blob())
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 64
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(bitmap, 0, 0, 64, 64)
      theme = buildTheme(mainColour(ctx.getImageData(0, 0, 64, 64).data))
    }
    if (run !== latest) return // a newer refresh has started
    apply(theme)
    try { localStorage.setItem(KEY, JSON.stringify(theme)) } catch { /* storage blocked */ }
  } catch (e) {
    console.warn('Theme not updated:', e) // keep the current colour
  }
}

import type { Handler } from '@netlify/functions'
import { admin } from '../lib/supabaseAdmin'
import { signatureValid, verifyTransaction } from '../lib/paystack'

// Paystack calls this URL (server to server) after a successful payment. Only here does an order become "paid".
// The browser redirect is never trusted, because anyone can open the return URL.
const bad = (code: number, msg: string) => { console.error('Paystack webhook rejected:', msg); return { statusCode: code, body: msg } }

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' }
  const raw = event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString('utf8') : (event.body ?? '')

  // 1. Signature over the raw body
  if (!signatureValid(raw, event.headers['x-paystack-signature'])) return bad(401, 'bad signature')

  let evt: { event?: string; data?: { reference?: string } }
  try { evt = JSON.parse(raw) } catch { return bad(400, 'bad json') }
  if (evt.event !== 'charge.success') return { statusCode: 200, body: 'ignored' }   // acknowledge other events
  const reference = evt.data?.reference ?? ''

  try {
    const db = admin()
    const { data: order, error } = await db.from('orders').select('id,status,amount_cents').eq('id', reference).maybeSingle()
    if (error) throw error
    if (!order) return bad(404, 'unknown order')
    if (order.status === 'paid') return { statusCode: 200, body: 'already paid' }

    // 2. Ask Paystack directly: it must say success, the exact amount we stored, and ZAR
    const tx = await verifyTransaction(reference)
    if (tx.status !== 'success') return bad(400, `status ${tx.status}`)
    if (tx.amount !== order.amount_cents) return bad(400, 'amount mismatch')
    if (tx.currency !== 'ZAR') return bad(400, 'currency mismatch')

    const { error: upErr } = await db.from('orders')
      .update({ status: 'paid', paid_at: new Date().toISOString(), pf_payment_id: String(tx.id) })
      .eq('id', order.id)
    if (upErr) throw upErr
    return { statusCode: 200, body: 'OK' }
  } catch (e) {
    console.error('Paystack webhook failed', e)
    return { statusCode: 500, body: 'error' }   // non-200 makes Paystack retry later
  }
}

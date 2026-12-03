import { createHmac, timingSafeEqual } from 'node:crypto'

const API = 'https://api.paystack.co'

export const paystackSecret = () => {
  const k = process.env.PAYSTACK_SECRET_KEY
  if (!k) throw new Error('PAYSTACK_SECRET_KEY is not set')
  return k
}

const call = async (path: string, init?: RequestInit) => {
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${paystackSecret()}`, 'content-type': 'application/json', ...(init?.headers ?? {}) }
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.status !== true) throw new Error(`Paystack error ${res.status}: ${data.message ?? 'unknown'}`)
  return data.data
}

export interface InitInput { email: string; amountCents: number; reference: string; callbackUrl: string; metadata?: Record<string, unknown> }

// Paystack amounts are in the smallest unit (cents for ZAR), which is exactly what we store.
export const initializeTransaction = (i: InitInput): Promise<{ authorization_url: string; reference: string }> =>
  call('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({ email: i.email, amount: i.amountCents, currency: 'ZAR', reference: i.reference, callback_url: i.callbackUrl, metadata: i.metadata })
  })

export const verifyTransaction = (reference: string): Promise<{ status: string; amount: number; currency: string; reference: string; id: number }> =>
  call(`/transaction/verify/${encodeURIComponent(reference)}`)

// Paystack signs the RAW body with HMAC-SHA512 using the secret key and sends it in x-paystack-signature.
export const signatureValid = (rawBody: string, signature: string | undefined) => {
  if (!signature) return false
  const expected = createHmac('sha512', paystackSecret()).update(rawBody).digest('hex')
  const a = Buffer.from(expected), b = Buffer.from(signature)
  return a.length === b.length && timingSafeEqual(a, b)
}

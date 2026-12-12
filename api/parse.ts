// POST /api/parse
// Turns a khata photo, a voice note or a typed sentence into structured udhaar entries
// using Gemini with a JSON response schema. The API key never leaves the server.

type Kind = 'image' | 'audio' | 'text'

interface ParseRequest {
  kind: Kind
  mimeType?: string
  data?: string // base64 for image/audio
  text?: string // for kind=text
  customers?: { id: string; name: string }[]
  today?: string // YYYY-MM-DD in the shop's timezone
}

interface ParsedItem {
  name: string
  qty?: string | null
  price?: number | null
}

interface ParsedEntry {
  customerName: string
  matchedCustomerId: string | null
  type: 'credit' | 'payment'
  amount: number
  items: ParsedItem[]
  date: string | null
  note: string | null
  confidence: number
}

interface ParseResponse {
  language: string
  transcript: string
  entries: ParsedEntry[]
  warnings: string[]
  model: string
}

// Minimal shapes of the Vercel Node request/response helpers we use.
interface Req {
  method?: string
  body?: unknown
  headers: Record<string, string | string[] | undefined>
}
interface Res {
  status(code: number): Res
  json(body: unknown): void
  setHeader(name: string, value: string): void
}

const MAX_B64 = 3_500_000 // ~2.6 MB binary, under Vercel's 4.5 MB body limit
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
const AUDIO_TYPES = ['audio/wav', 'audio/x-wav', 'audio/mp3', 'audio/mpeg', 'audio/aac', 'audio/ogg', 'audio/flac', 'audio/webm', 'audio/mp4']

// Best-effort per-instance rate limit so a public demo link can't drain the free quota.
const hits = new Map<string, number[]>()
function rateLimited(ip: string): boolean {
  const now = Date.now()
  const windowMs = 10 * 60 * 1000
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs)
  list.push(now)
  hits.set(ip, list)
  return list.length > 30
}

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    language: { type: 'STRING', description: 'Main language of the input, e.g. Tamil, Hindi, English, Tanglish, Hinglish' },
    transcript: {
      type: 'STRING',
      description: 'Audio: verbatim transcript in the original script. Image: the page read line by line. Text: the input.',
    },
    entries: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          customerName: { type: 'STRING', description: 'Customer name in English letters (transliterated)' },
          matchedCustomerId: { type: 'STRING', nullable: true, description: 'id from the existing customer list, or null' },
          type: { type: 'STRING', enum: ['credit', 'payment'] },
          amount: { type: 'NUMBER', description: 'Rupees, positive' },
          items: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                name: { type: 'STRING', description: 'Item name in English, e.g. Rice, Toor dal, Groundnut oil' },
                qty: { type: 'STRING', nullable: true, description: 'e.g. 5 kg, 1 L, 2 pkt' },
                price: { type: 'NUMBER', nullable: true },
              },
              required: ['name'],
            },
          },
          date: { type: 'STRING', nullable: true, description: 'YYYY-MM-DD or null if not written' },
          note: { type: 'STRING', nullable: true },
          confidence: { type: 'NUMBER', description: '0 to 1: how sure you are of the name and amount' },
        },
        required: ['customerName', 'type', 'amount', 'items', 'confidence'],
      },
    },
    warnings: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Anything unreadable or ambiguous, in short English' },
  },
  required: ['language', 'transcript', 'entries', 'warnings'],
}

function buildPrompt(kind: Kind, customers: { id: string; name: string }[], today: string): string {
  const source =
    kind === 'image'
      ? 'The image is a page from a handwritten credit notebook (khata / bahi / kanakku notebook) or a bill from an Indian kirana (small grocery) shop.'
      : kind === 'audio'
        ? 'The audio is the shop owner speaking to record credit transactions. They may speak Tamil, Hindi, English or a mix (Tanglish, Hinglish), e.g. "Ravi rendu kilo arisi, oru litre ennai, 240 rupees udhaar" or "Lakshmi 500 kuduthaanga".'
        : 'The text was typed by the shop owner to record credit transactions, in English, Tamil, Hindi or a mix, e.g. "Ravi 2kg rice 1L oil 240 udhaar, Lakshmi paid 500".'

  return `You help an Indian kirana shop owner keep their udhaar (credit) ledger.
${source}

Extract every customer transaction.
- type "credit": the customer took goods on credit and now owes more. Words: udhaar, baaki, credit, kadan, கடன், பாக்கி, உதார், उधार, बाकी, खाते में.
- type "payment": the customer paid money back. Words: paid, jama, received, varavu, kuduthaanga, கொடுத்தார், கட்டினார், வரவு, जमा, दिया, चुकाया, or a line marked paid / crossed out with "paid".
- amount: total rupees for that line. If items have prices, amount is their sum. Read Indian formats: Rs, ₹, /-, 1,250.
- items: what was bought, item names translated to simple English (arisi = Rice, ennai = Oil, paruppu = Dal, sakkarai = Sugar, paal = Milk, aata = Atta, cheeni = Sugar, tel = Oil). Empty list for payments.
- customerName: as written, transliterated to English letters (e.g. ரவி -> Ravi, प्रिया -> Priya).
- matchedCustomerId: if the name clearly refers to someone in the existing customer list (same first name, spelling variant, initial, or transliteration), give that id; otherwise null. Do not guess between two similar customers.
- date: YYYY-MM-DD. Today is ${today}. Dates written as day/month belong to the most recent such date not after today. null if no date applies to the line.
- confidence: lower it when handwriting or audio is unclear.
- Do not invent entries. Skip page totals and headings. If nothing is readable, return an empty entries list and explain in warnings.

Existing customers (id: name):
${customers.length ? customers.map((c) => `${c.id}: ${c.name}`).join('\n') : '(none yet)'}`
}

function candidateModels(): string[] {
  const list = [process.env.GEMINI_MODEL, 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash']
  return [...new Set(list.filter((m): m is string => !!m && m.trim().length > 0).map((m) => m.trim()))]
}

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function callGemini(model: string, key: string, parts: unknown[]): Promise<unknown> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 50_000)
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
      signal: ctrl.signal,
    })
    const body = (await r.json().catch(() => ({}))) as {
      error?: { message?: string }
      candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[]
    }
    if (!r.ok) throw new HttpError(r.status, body.error?.message ?? `Gemini returned ${r.status}`)
    const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
    if (!text) throw new HttpError(502, `Gemini returned no content (${body.candidates?.[0]?.finishReason ?? 'unknown'})`)
    return JSON.parse(text)
  } finally {
    clearTimeout(timer)
  }
}

function clean(raw: unknown, customers: { id: string }[], today: string): Omit<ParseResponse, 'model'> {
  const r = (raw ?? {}) as Partial<ParseResponse>
  const ids = new Set(customers.map((c) => c.id))
  const isDate = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
  const entries = (Array.isArray(r.entries) ? r.entries : [])
    .slice(0, 60)
    .map((e): ParsedEntry | null => {
      const amount = Math.round(Math.abs(Number(e?.amount)) * 100) / 100
      const name = String(e?.customerName ?? '').trim().slice(0, 60)
      if (!name || !Number.isFinite(amount) || amount <= 0) return null
      return {
        customerName: name,
        matchedCustomerId: e.matchedCustomerId && ids.has(e.matchedCustomerId) ? e.matchedCustomerId : null,
        type: e.type === 'payment' ? 'payment' : 'credit',
        amount,
        items: (Array.isArray(e.items) ? e.items : []).slice(0, 30).map((i) => ({
          name: String(i?.name ?? '').slice(0, 60),
          qty: i?.qty ? String(i.qty).slice(0, 20) : null,
          price: Number.isFinite(Number(i?.price)) && i?.price != null ? Number(i.price) : null,
        })).filter((i) => i.name),
        date: isDate(e.date) && e.date <= today ? e.date : null,
        note: e.note ? String(e.note).slice(0, 140) : null,
        confidence: Math.max(0, Math.min(1, Number(e.confidence) || 0.5)),
      }
    })
    .filter((e): e is ParsedEntry => e !== null)
  return {
    language: String(r.language ?? '').slice(0, 40),
    transcript: String(r.transcript ?? '').slice(0, 4000),
    entries,
    warnings: (Array.isArray(r.warnings) ? r.warnings : []).map(String).slice(0, 10),
  }
}

function mockResponse(kind: Kind, customers: { id: string; name: string }[], today: string): ParseResponse {
  const find = (n: string) => customers.find((c) => c.name.toLowerCase().startsWith(n.toLowerCase()))?.id ?? null
  const base: Omit<ParseResponse, 'model'> =
    kind !== 'image'
      ? {
          language: 'Tanglish',
          transcript: 'Ravi rendu kilo arisi, oru litre ennai, 240 rupees udhaar. Lakshmi 500 kuduthaanga.',
          entries: [
            { customerName: 'Ravi', matchedCustomerId: find('Ravi'), type: 'credit', amount: 240, items: [{ name: 'Rice', qty: '2 kg', price: 120 }, { name: 'Oil', qty: '1 L', price: 120 }], date: today, note: null, confidence: 0.93 },
            { customerName: 'Lakshmi', matchedCustomerId: find('Lakshmi'), type: 'payment', amount: 500, items: [], date: today, note: null, confidence: 0.95 },
          ],
          warnings: [],
        }
      : {
          language: 'Tamil + English',
          transcript: 'Ravi - Rice 5kg, Oil 1L - 420\nLakshmi - jama 500\nSelvam - Sugar 2kg, Tea 250g - 230\nFathima - Milk 4 pkt - 112',
          entries: [
            { customerName: 'Ravi', matchedCustomerId: find('Ravi'), type: 'credit', amount: 420, items: [{ name: 'Ponni rice', qty: '5 kg', price: 300 }, { name: 'Groundnut oil', qty: '1 L', price: 120 }], date: today, note: null, confidence: 0.9 },
            { customerName: 'Lakshmi', matchedCustomerId: find('Lakshmi'), type: 'payment', amount: 500, items: [], date: today, note: null, confidence: 0.92 },
            { customerName: 'Selvam', matchedCustomerId: null, type: 'credit', amount: 230, items: [{ name: 'Sugar', qty: '2 kg', price: 90 }, { name: 'Tea powder', qty: '250 g', price: 140 }], date: today, note: null, confidence: 0.84 },
            { customerName: 'Fathima', matchedCustomerId: find('Fathima'), type: 'credit', amount: 112, items: [{ name: 'Milk', qty: '4 pkt', price: 112 }], date: today, note: null, confidence: 0.62 },
          ],
          warnings: ['Line 4 amount is smudged; please check.'],
        }
  return { ...base, model: 'mock' }
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('cache-control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' })

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as ParseRequest | undefined
  if (!body || !['image', 'audio', 'text'].includes(body.kind)) return res.status(400).json({ error: 'kind must be image, audio or text' })

  const today = /^\d{4}-\d{2}-\d{2}$/.test(body.today ?? '') ? body.today! : new Date().toISOString().slice(0, 10)
  const customers = (Array.isArray(body.customers) ? body.customers : [])
    .slice(0, 500)
    .map((c) => ({ id: String(c.id).slice(0, 64), name: String(c.name).slice(0, 60) }))

  const parts: unknown[] = []
  if (body.kind === 'text') {
    const text = String(body.text ?? '').trim()
    if (!text) return res.status(400).json({ error: 'text is empty' })
    if (text.length > 2000) return res.status(413).json({ error: 'text is too long' })
    parts.push({ text: `Shop owner typed:\n"""${text}"""` })
  } else {
    const mime = String(body.mimeType ?? '').split(';')[0].toLowerCase()
    const allowed = body.kind === 'image' ? IMAGE_TYPES : AUDIO_TYPES
    if (!allowed.includes(mime)) return res.status(415).json({ error: `Unsupported ${body.kind} type: ${mime || 'none'}` })
    if (!body.data || typeof body.data !== 'string') return res.status(400).json({ error: 'data is missing' })
    if (body.data.length > MAX_B64) return res.status(413).json({ error: 'File is too large. Try a smaller photo or a shorter recording.' })
    parts.push({ inlineData: { mimeType: mime, data: body.data } })
  }
  parts.push({ text: buildPrompt(body.kind, customers, today) })

  if (process.env.MOCK_AI === '1') return res.status(200).json(mockResponse(body.kind, customers, today))

  const key = process.env.GEMINI_API_KEY
  if (!key) return res.status(503).json({ error: 'AI is not configured on this server (GEMINI_API_KEY missing).', code: 'no_key' })

  const fwd = req.headers['x-forwarded-for']
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd ?? 'local').split(',')[0].trim()
  if (rateLimited(ip)) return res.status(429).json({ error: 'Too many requests. Please wait a few minutes.', code: 'rate_limited' })

  let lastErr: HttpError | Error | null = null
  for (const model of candidateModels()) {
    try {
      const raw = await callGemini(model, key, parts)
      return res.status(200).json({ ...clean(raw, customers, today), model })
    } catch (err) {
      lastErr = err as Error
      const status = err instanceof HttpError ? err.status : 0
      // Only fall through to the next model when this one is missing or unavailable.
      if (![404, 400, 500, 502, 503].includes(status) && status !== 0) break
      if (status === 400 && !/model|not found|not supported/i.test((err as Error).message)) break
    }
  }
  const status = lastErr instanceof HttpError ? lastErr.status : 502
  const code = status === 429 ? 'rate_limited' : 'ai_failed'
  return res
    .status(status === 429 ? 429 : 502)
    .json({ error: status === 429 ? 'The free AI quota is busy right now. Please try again in a minute.' : `AI could not read this: ${lastErr?.message ?? 'unknown error'}`, code })
}

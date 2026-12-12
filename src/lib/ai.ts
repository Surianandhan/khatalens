import type { Customer, ParseResult } from './types'
import { todayISO } from './format'

export class AiError extends Error {
  code: string
  constructor(message: string, code = 'ai_failed') {
    super(message)
    this.code = code
  }
}

type Input = { kind: 'image' | 'audio'; mimeType: string; data: string } | { kind: 'text'; text: string }

export async function parseKhata(input: Input, customers: Customer[]): Promise<ParseResult> {
  let r: Response
  try {
    r = await fetch('/api/parse', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...input, customers: customers.map((c) => ({ id: c.id, name: c.name })), today: todayISO() }),
    })
  } catch {
    throw new AiError('No internet connection. Your khata is safe; try again when you are online.', 'offline')
  }
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new AiError(body.error ?? `Server error ${r.status}`, body.code ?? 'ai_failed')
  return body as ParseResult
}

export async function aiStatus(): Promise<{ ai: boolean; mock?: boolean }> {
  try {
    const r = await fetch('/api/health')
    return r.ok ? await r.json() : { ai: false }
  } catch {
    return { ai: false }
  }
}

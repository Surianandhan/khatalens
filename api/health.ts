// GET /api/health: tells the app whether AI parsing is available.
interface Res {
  status(code: number): Res
  json(body: unknown): void
  setHeader(name: string, value: string): void
}

export default function handler(_req: unknown, res: Res) {
  res.setHeader('cache-control', 'no-store')
  res.status(200).json({ ok: true, ai: Boolean(process.env.GEMINI_API_KEY) || process.env.MOCK_AI === '1', mock: process.env.MOCK_AI === '1' })
}

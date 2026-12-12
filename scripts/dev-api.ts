// Local stand-in for Vercel's Node runtime: serves api/*.ts on :3001 (Vite proxies /api here).
// Run with: MOCK_AI=1 npm run dev:api   or   GEMINI_API_KEY=... npm run dev:api
import http from 'node:http'
import parse from '../api/parse.ts'
import health from '../api/health.ts'

const routes: Record<string, (req: any, res: any) => unknown> = { '/api/parse': parse, '/api/health': health }

http
  .createServer(async (req, res) => {
    const handler = routes[(req.url ?? '').split('?')[0]]
    const r = res as any
    r.status = (c: number) => ((res.statusCode = c), r)
    r.json = (b: unknown) => {
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify(b))
    }
    if (!handler) return r.status(404).json({ error: 'not found' })
    const chunks: Buffer[] = []
    for await (const c of req) chunks.push(c as Buffer)
    const raw = Buffer.concat(chunks).toString('utf8')
    ;(req as any).body = raw ? JSON.parse(raw) : undefined
    try {
      await handler(req, r)
    } catch (e) {
      console.error(e)
      r.status(500).json({ error: String(e) })
    }
  })
  .listen(3001, () => console.log('API on http://localhost:3001'))

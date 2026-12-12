import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Mic, Send, Square } from 'lucide-react'
import { useAppState } from '../lib/store'
import { useT } from '../lib/i18n'
import { startRecording, type Recorder } from '../lib/audio'
import { AiError, parseKhata } from '../lib/ai'
import type { ParseResult, Source } from '../lib/types'
import { Button, Card, toast } from '../components/ui'
import { Review } from '../components/Review'

const EXAMPLES = [
  { lang: 'Tanglish', text: 'Ravi rendu kilo arisi, oru litre ennai, 240 rupees udhaar' },
  { lang: 'தமிழ்', text: 'லட்சுமி அக்கா 500 ரூபாய் கொடுத்தாங்க' },
  { lang: 'हिंदी', text: 'प्रिया जी 5 किलो आटा, 1 लीटर तेल, 430 रुपये उधार' },
  { lang: 'English', text: 'Selvam paid 300, Karthik took 2 Maggi and milk for 90' },
]

const MAX_SECONDS = 60

export default function Voice() {
  const { customers } = useAppState()
  const { t } = useT()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const typeMode = params.get('mode') === 'type'
  const textRef = useRef<HTMLTextAreaElement>(null)
  const rec = useRef<Recorder | null>(null)
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [result, setResult] = useState<{ r: ParseResult; n: number; source: Source } | null>(null)

  useEffect(() => {
    if (typeMode) textRef.current?.focus()
  }, [typeMode])

  useEffect(() => {
    if (!recording) return
    const started = Date.now()
    const id = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000)
      setSeconds(s)
      if (s >= MAX_SECONDS) stop()
    }, 250)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording])

  useEffect(() => () => rec.current?.cancel(), [])

  async function start() {
    setError(null)
    setResult(null)
    try {
      rec.current = await startRecording()
      setSeconds(0)
      setRecording(true)
    } catch {
      setError(t('voice.micBlocked'))
    }
  }

  async function stop() {
    const r = rec.current
    if (!r) return
    rec.current = null
    setRecording(false)
    setBusy(true)
    try {
      const audio = await r.stop()
      if (audio.seconds < 0.8) throw new Error('Recording was too short. Tap, speak, then tap again.')
      const parsed = await parseKhata({ kind: 'audio', mimeType: audio.mimeType, data: audio.base64 }, customers)
      setResult({ r: parsed, n: Date.now(), source: 'voice' })
    } catch (e) {
      setError(e instanceof AiError && e.code === 'no_key' ? t('err.noAi') : (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function submitText() {
    if (!text.trim()) return
    setError(null)
    setResult(null)
    setBusy(true)
    try {
      const parsed = await parseKhata({ kind: 'text', text }, customers)
      setResult({ r: parsed, n: Date.now(), source: 'text' })
    } catch (e) {
      setError(e instanceof AiError && e.code === 'no_key' ? t('err.noAi') : (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4 p-4">
      <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm font-semibold text-ink">
        <ArrowLeft size={18} /> {t('back')}
      </button>
      <h1 className="font-display text-2xl font-bold">{typeMode ? t('add.type') : t('voice.title')}</h1>

      {!result && (
        <>
          {!typeMode && (
            <Card className="flex flex-col items-center gap-4 px-5 py-8">
              <p className="text-center text-sm text-muted">{t('voice.intro')}</p>
              <button
                onClick={recording ? stop : start}
                disabled={busy}
                className={`flex h-28 w-28 items-center justify-center rounded-full text-white shadow-xl transition active:scale-95 disabled:opacity-60 ${recording ? 'recording bg-due' : 'bg-ink'}`}
                aria-label={recording ? t('voice.tapToStop') : t('voice.tapToStart')}
              >
                {recording ? <Square size={40} fill="currentColor" /> : <Mic size={48} />}
              </button>
              <div className="h-6 text-center font-display text-lg font-semibold text-ink">
                {busy ? t('voice.understanding') : recording ? `${t('voice.listening')} 0:${String(seconds).padStart(2, '0')}` : t('voice.tapToStart')}
              </div>
              <div className="w-full">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{t('voice.examples')}</div>
                <ul className="space-y-1.5">
                  {EXAMPLES.map((e) => (
                    <li key={e.text} className="rounded-xl bg-ink-50 px-3 py-2 text-sm">
                      <span className="mr-1.5 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-muted">{e.lang}</span>“{e.text}”
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          )}

          <Card className="space-y-3 p-4">
            <div className="text-sm font-semibold text-muted">{t('voice.orType')}</div>
            <textarea
              ref={textRef}
              rows={3}
              className="w-full resize-none rounded-xl border border-ink-100 p-3 text-base outline-none focus:border-ink focus:ring-2 focus:ring-ink/15"
              placeholder={t('voice.typePlaceholder')}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {typeMode &&
                EXAMPLES.map((e) => (
                  <button key={e.text} onClick={() => setText(e.text)} className="rounded-full bg-ink-50 px-3 py-1 text-xs text-ink">
                    {e.lang}
                  </button>
                ))}
            </div>
            <Button className="w-full" onClick={submitText} disabled={busy || !text.trim()}>
              <Send size={16} /> {busy ? t('voice.understanding') : t('voice.read')}
            </Button>
          </Card>
        </>
      )}

      {error && <Card className="p-4 text-sm text-due">{error}</Card>}

      {result && (
        <>
          <Review
            key={result.n}
            result={result.r}
            source={result.source}
            onSaved={(n) => {
              toast(t('review.saved', { n }))
              nav('/')
            }}
          />
          <Button variant="ghost" className="w-full" onClick={() => setResult(null)}>
            {t('voice.tapToStart')}
          </Button>
        </>
      )}
    </div>
  )
}

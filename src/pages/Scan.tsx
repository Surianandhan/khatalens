import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Camera, ImageUp, RotateCcw } from 'lucide-react'
import { useAppState } from '../lib/store'
import { useT } from '../lib/i18n'
import { compressImage } from '../lib/image'
import { AiError, parseKhata } from '../lib/ai'
import type { ParseResult } from '../lib/types'
import { Button, Card, toast } from '../components/ui'
import { Review } from '../components/Review'

export const SAMPLES = [
  { src: '/samples/khata-tamil-english.jpg', label: 'Tamil + English khata' },
  { src: '/samples/khata-hindi.jpg', label: 'Hindi khata' },
  { src: '/samples/bill-printed.jpg', label: 'Printed bill' },
]

export default function Scan() {
  const { customers } = useAppState()
  const { t } = useT()
  const nav = useNavigate()
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ r: ParseResult; n: number } | null>(null)

  async function run(blob: Blob) {
    setError(null)
    setResult(null)
    setBusy(true)
    try {
      const img = await compressImage(blob)
      setPreview(img.dataUrl)
      const r = await parseKhata({ kind: 'image', mimeType: img.mimeType, data: img.base64 }, customers)
      setResult({ r, n: Date.now() })
    } catch (e) {
      setError(e instanceof AiError && e.code === 'no_key' ? t('err.noAi') : (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function runSample(src: string) {
    const blob = await fetch(src).then((r) => r.blob())
    await run(blob)
  }

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) run(f)
  }

  return (
    <div className="space-y-4 p-4">
      <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm font-semibold text-ink">
        <ArrowLeft size={18} /> {t('back')}
      </button>
      <h1 className="font-display text-2xl font-bold">{t('scan.title')}</h1>

      {!preview && !busy && (
        <>
          <p className="text-sm text-muted">{t('scan.intro')}</p>
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" onClick={() => cameraRef.current?.click()}>
              <Camera size={22} /> {t('scan.takePhoto')}
            </Button>
            <Button size="lg" variant="secondary" onClick={() => galleryRef.current?.click()}>
              <ImageUp size={22} /> {t('scan.gallery')}
            </Button>
          </div>
          <section>
            <h2 className="mb-2 mt-2 text-sm font-semibold text-muted">{t('scan.samples')}</h2>
            <div className="grid grid-cols-3 gap-3">
              {SAMPLES.map((s) => (
                <button key={s.src} onClick={() => runSample(s.src)} className="group overflow-hidden rounded-xl bg-white text-left shadow-sm ring-1 ring-ink-100 transition hover:ring-ink">
                  <img src={s.src} alt={s.label} className="aspect-[3/4] w-full object-cover object-top" loading="lazy" />
                  <div className="p-2 text-[11px] font-semibold leading-tight text-ink-800">{s.label}</div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={galleryRef} type="file" accept="image/*" hidden onChange={onFile} />

      {preview && (
        <Card className="relative overflow-hidden">
          <img src={preview} alt="Your khata page" className={`max-h-80 w-full object-contain ${busy ? 'opacity-70' : ''}`} />
          {busy && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="scanline h-full w-full">
                <div className="h-1 w-full bg-marigold shadow-[0_0_24px_6px_rgb(242_169_0/0.6)]" />
              </div>
            </div>
          )}
        </Card>
      )}
      {busy && <p className="text-center font-display text-lg font-semibold text-ink">{t('scan.reading')}</p>}

      {error && (
        <Card className="space-y-3 p-4">
          <p className="text-sm text-due">{error}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setPreview(null)
              setError(null)
            }}
          >
            <RotateCcw size={16} /> {t('scan.again')}
          </Button>
        </Card>
      )}

      {result && (
        <>
          <Review
            key={result.n}
            result={result.r}
            source="photo"
            onSaved={(n) => {
              toast(t('review.saved', { n }))
              nav('/')
            }}
          />
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setResult(null)
              setPreview(null)
            }}
          >
            <RotateCcw size={16} /> {t('scan.again')}
          </Button>
        </>
      )}
    </div>
  )
}

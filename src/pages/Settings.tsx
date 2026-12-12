import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, FileJson, RotateCcw, Sparkles, Store, Upload } from 'lucide-react'
import { actions, useAppState } from '../lib/store'
import { LANGS, useT } from '../lib/i18n'
import { toCSV } from '../lib/ledger'
import { todayISO } from '../lib/format'
import { isValidUpi } from '../lib/upi'
import { aiStatus } from '../lib/ai'
import { Button, Card, Field, inputCls, toast } from '../components/ui'

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Settings() {
  const state = useAppState()
  const { shop, uiLang } = state
  const { t } = useT()
  const nav = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({ name: shop?.name ?? '', owner: shop?.owner ?? '', upiId: shop?.upiId ?? '', city: shop?.city ?? '' })
  const [ai, setAi] = useState<boolean | null>(null)
  useEffect(() => {
    aiStatus().then((s) => setAi(s.ai))
  }, [])
  const upiOk = isValidUpi(form.upiId)

  return (
    <div className="space-y-4 p-4">
      <h1 className="font-display text-2xl font-bold">{t('set.title')}</h1>

      <Card className="space-y-4 p-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <Store size={18} /> {t('set.shop')}
        </h2>
        <Field label={t('set.shopName')}>
          <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label={t('set.owner')}>
          <input className={inputCls} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
        </Field>
        <Field label={t('set.upi')} hint={form.upiId && !upiOk ? 'Format: name@bank, e.g. murugan@okaxis' : undefined}>
          <input className={inputCls} value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value.trim() })} placeholder="yourname@okaxis" autoCapitalize="none" />
        </Field>
        <Field label={t('set.city')}>
          <input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </Field>
        <Button
          className="w-full"
          disabled={!form.name.trim() || !upiOk}
          onClick={() => {
            const changedUpi = shop?.upiId !== form.upiId
            actions.setShop({ ...form, name: form.name.trim(), owner: form.owner.trim(), isDemo: shop?.isDemo && !changedUpi })
            toast(t('save') + ' ✓')
          }}
        >
          {t('save')}
        </Button>
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="font-display text-lg font-bold">{t('set.language')}</h2>
        <div className="grid grid-cols-3 gap-2">
          {LANGS.map((l) => (
            <button key={l.code} onClick={() => actions.setUiLang(l.code)} className={`h-11 rounded-xl text-sm font-semibold ${uiLang === l.code ? 'bg-ink text-white' : 'bg-ink-50 text-ink'}`}>
              {l.label}
            </button>
          ))}
        </div>
      </Card>

      <Card className="flex items-center gap-3 p-4">
        <Sparkles size={20} className="text-marigold-600" />
        <div className="flex-1 font-semibold">{t('set.ai')}</div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ai ? 'bg-paid-50 text-paid' : ai === false ? 'bg-due-50 text-due' : 'bg-ink-50 text-muted'}`}>
          {ai === null ? '…' : ai ? t('set.aiOn') : t('set.aiOff')}
        </span>
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="font-display text-lg font-bold">{t('set.data')}</h2>
        <p className="text-sm text-muted">{t('set.dataHint')}</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => download(`khata-${todayISO()}.csv`, toCSV(state.customers, state.entries), 'text/csv')}>
            <Download size={16} /> {t('set.csv')}
          </Button>
          <Button variant="secondary" onClick={() => download(`khatalens-backup-${todayISO()}.json`, JSON.stringify(state), 'application/json')}>
            <FileJson size={16} /> {t('set.backup')}
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> {t('set.restore')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              actions.loadDemo()
              nav('/')
            }}
          >
            <Store size={16} /> {t('set.demo')}
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              actions.importBackup(JSON.parse(await f.text()))
              toast('Backup restored')
              nav('/')
            } catch (err) {
              toast((err as Error).message)
            }
          }}
        />
        <Button
          variant="danger"
          className="w-full"
          onClick={() => {
            if (confirm(t('set.resetConfirm'))) {
              actions.reset()
              nav('/')
            }
          }}
        >
          <RotateCcw size={16} /> {t('set.reset')}
        </Button>
      </Card>

      <p className="pb-4 text-center text-xs text-muted">KhataLens · built in 48 hours for Rack It Up 2026</p>
    </div>
  )
}

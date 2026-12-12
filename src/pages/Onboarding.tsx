import { useState } from 'react'
import { Camera, MessageCircle, Mic, Store, WifiOff } from 'lucide-react'
import { actions, useAppState } from '../lib/store'
import { LANGS, useT } from '../lib/i18n'
import { isValidUpi } from '../lib/upi'
import { Button, Field, Logo, inputCls } from '../components/ui'

export default function Onboarding() {
  const { uiLang } = useAppState()
  const { t } = useT()
  const [setup, setSetup] = useState(false)
  const [form, setForm] = useState({ name: '', owner: '', upiId: '', city: '' })
  const ok = form.name.trim() && isValidUpi(form.upiId)

  return (
    <div className={`min-h-full bg-ink text-white lang-${uiLang}`}>
      <div className="mx-auto flex min-h-full max-w-md flex-col px-6 pb-8 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo size={34} />
            <span className="font-display text-xl font-bold">KhataLens</span>
          </div>
          <div className="flex rounded-full bg-ink-800 p-0.5">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => actions.setUiLang(l.code)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${uiLang === l.code ? 'bg-marigold text-ink-900' : 'text-ink-200'}`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {!setup ? (
          <>
            <div className="mt-10 flex-1">
              <h1 className="font-display text-4xl font-extrabold leading-[1.1]">{t('onb.title')}</h1>
              <p className="mt-3 text-lg text-ink-200">{t('tagline')}</p>
              <ul className="mt-8 space-y-4">
                {[
                  { icon: Camera, text: t('add.scanHint') },
                  { icon: Mic, text: t('add.voiceHint') },
                  { icon: MessageCircle, text: t('cust.remind') + ' + UPI' },
                  { icon: WifiOff, text: t('set.dataHint') },
                ].map((f) => (
                  <li key={f.text} className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-marigold text-ink-900">
                      <f.icon size={20} />
                    </span>
                    <span className="text-[15px] leading-snug">{f.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-10 space-y-3">
              <Button size="lg" className="w-full bg-marigold !text-ink-900 hover:bg-marigold-600" onClick={() => actions.loadDemo()}>
                <Store size={20} /> {t('onb.demo')}
              </Button>
              <p className="text-center text-xs text-ink-200">{t('onb.demoHint')}</p>
              <Button size="lg" variant="ghost" className="w-full !text-white ring-1 ring-ink-600 hover:bg-ink-800" onClick={() => setSetup(true)}>
                {t('onb.setup')}
              </Button>
            </div>
          </>
        ) : (
          <form
            className="mt-8 space-y-4 rounded-3xl bg-white p-5 text-ink-900"
            onSubmit={(e) => {
              e.preventDefault()
              if (ok) actions.setShop({ name: form.name.trim(), owner: form.owner.trim(), upiId: form.upiId.trim(), city: form.city.trim() })
            }}
          >
            <h1 className="font-display text-2xl font-bold">{t('onb.setup')}</h1>
            <Field label={t('set.shopName')}>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            </Field>
            <Field label={t('set.owner')}>
              <input className={inputCls} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
            </Field>
            <Field label={t('set.upi')} hint="name@bank, e.g. murugan@okaxis">
              <input className={inputCls} value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value.trim() })} autoCapitalize="none" placeholder="yourname@okaxis" />
            </Field>
            <Field label={t('set.city')}>
              <input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </Field>
            <Button size="lg" type="submit" className="w-full" disabled={!ok}>
              {t('onb.start')}
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={() => setSetup(false)}>
              {t('back')}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

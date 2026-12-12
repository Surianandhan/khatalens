import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import QRCode from 'qrcode'
import { Home, Plus, Settings, Users } from 'lucide-react'
import { actions, useAppState } from '../lib/store'
import { LANGS, useT } from '../lib/i18n'
import { Logo, Toaster } from './ui'
import { AddSheet } from './AddSheet'

export function Layout({ children }: { children: ReactNode }) {
  const { shop, uiLang } = useAppState()
  const { t } = useT()
  const [addOpen, setAddOpen] = useState(false)
  const loc = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  useEffect(() => {
    setAddOpen(false)
    window.scrollTo(0, 0)
    mainRef.current?.scrollTo(0, 0)
  }, [loc.pathname])
  useEffect(() => {
    document.documentElement.lang = uiLang
  }, [uiLang])

  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive ? 'text-ink' : 'text-muted'}`

  return (
    <div className="flex min-h-full justify-center lg:gap-10 lg:px-8 lg:py-8">
      <DesktopAside />
      <div className={`relative flex min-h-full w-full max-w-md flex-col bg-ink-50 lg:h-[calc(100vh-4rem)] lg:min-h-0 lg:overflow-hidden lg:rounded-[2rem] lg:shadow-2xl lg:ring-8 lg:ring-ink-900 lang-${uiLang}`}>
        <header className="sticky top-0 z-30 flex items-center gap-3 bg-ink px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
          <Logo size={30} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-lg font-bold leading-tight">{shop?.name ?? 'KhataLens'}</div>
            <div className="truncate text-[11px] text-ink-200">{shop?.isDemo ? t('demo.banner') : 'KhataLens'}</div>
          </div>
          <div className="flex rounded-full bg-ink-800 p-0.5" role="group" aria-label="Language">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => actions.setUiLang(l.code)}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${uiLang === l.code ? 'bg-marigold text-ink-900' : 'text-ink-200'}`}
                aria-pressed={uiLang === l.code}
              >
                {l.code === 'en' ? 'EN' : l.code === 'ta' ? 'த' : 'हि'}
              </button>
            ))}
          </div>
        </header>

        <main ref={mainRef} className="flex-1 overflow-y-auto pb-28">{children}</main>

        <nav className="fixed bottom-0 left-1/2 z-40 flex w-full max-w-md -translate-x-1/2 items-end border-t border-ink-100 bg-white px-2 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:absolute">
          <NavLink to="/" end className={tab}>
            <Home size={22} />
            {t('nav.home')}
          </NavLink>
          <NavLink to="/customers" className={tab}>
            <Users size={22} />
            {t('nav.customers')}
          </NavLink>
          <div className="flex flex-1 justify-center">
            <button
              onClick={() => setAddOpen(true)}
              className="-mt-7 flex h-16 w-16 items-center justify-center rounded-full bg-marigold text-ink-900 shadow-lg ring-4 ring-white transition active:scale-95"
              aria-label={t('add.title')}
            >
              <Plus size={30} strokeWidth={2.6} />
            </button>
          </div>
          <NavLink to="/settings" className={tab}>
            <Settings size={22} />
            {t('nav.settings')}
          </NavLink>
          <div className="flex-1" />
        </nav>
        <AddSheet open={addOpen} onClose={() => setAddOpen(false)} />
        <Toaster />
      </div>
    </div>
  )
}

// On a laptop, judges see the phone app plus a QR to open it on their own phone.
function DesktopAside() {
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toDataURL(window.location.origin, { margin: 1, width: 220, color: { dark: '#1F2A6B', light: '#FFFFFF' } }).then(setQr)
  }, [])
  return (
    <aside className="hidden w-80 shrink-0 flex-col justify-center gap-6 lg:flex">
      <div className="flex items-center gap-3">
        <Logo size={48} />
        <div>
          <div className="font-display text-3xl font-extrabold text-ink-900">KhataLens</div>
          <div className="text-sm text-muted">Smart udhaar khata for kirana stores</div>
        </div>
      </div>
      <p className="font-display text-2xl font-semibold leading-snug text-ink-800">
        Snap your khata.
        <br />
        Speak your udhaar.
        <br />
        <span className="text-marigold-600">Get paid on UPI.</span>
      </p>
      <ul className="space-y-2 text-sm text-ink-800">
        <li>📷 Reads handwritten khata pages and bills</li>
        <li>🎙️ Voice entries in Tamil, Hindi, English and mixes</li>
        <li>📲 WhatsApp reminders with a UPI pay link</li>
        <li>📶 Works offline, data stays on the phone</li>
      </ul>
      {qr && (
        <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm">
          <img src={qr} alt="QR code to open KhataLens on your phone" className="h-24 w-24" />
          <p className="text-sm text-muted">Built for the shopkeeper's phone. Scan to open it on yours.</p>
        </div>
      )}
    </aside>
  )
}

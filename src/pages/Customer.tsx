import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { ArrowLeft, Camera, Copy, Keyboard, Mic, Minus, PencilLine, Plus, QrCode, Share2, Trash2 } from 'lucide-react'
import { actions, useAppState } from '../lib/store'
import { LANGS, ago, useT } from '../lib/i18n'
import { ledgerFor, statsFor } from '../lib/ledger'
import { prettyDate, rupees } from '../lib/format'
import { payPageLink, reminderText, upiLink, whatsappLink } from '../lib/upi'
import type { Entry, EntryType, Lang } from '../lib/types'
import { Avatar, Button, Card, Field, Money, Sheet, WhatsAppIcon, inputCls, toast } from '../components/ui'
import { ManualEntrySheet } from '../components/ManualEntry'

const SOURCE_ICON = { photo: Camera, voice: Mic, text: Keyboard, manual: PencilLine, demo: PencilLine }

export default function CustomerPage() {
  const { id = '' } = useParams()
  const { customers, entries, reminders, shop } = useAppState()
  const { t, lang } = useT()
  const nav = useNavigate()
  const customer = customers.find((c) => c.id === id)
  const stats = useMemo(() => (customer ? statsFor([customer], entries, reminders)[0] : null), [customer, entries, reminders])
  const rows = useMemo(() => ledgerFor(id, entries), [id, entries])
  const [entrySheet, setEntrySheet] = useState<{ type: EntryType; amount?: number } | null>(null)
  const [remind, setRemind] = useState(false)
  const [qr, setQr] = useState(false)
  const [edit, setEdit] = useState(false)

  if (!customer || !stats) {
    return (
      <div className="p-6 text-center text-muted">
        <p>Customer not found.</p>
        <Link to="/customers" className="font-semibold text-ink">
          {t('back')}
        </Link>
      </div>
    )
  }

  const due = stats.balance > 0

  return (
    <div className="space-y-4 p-4">
      <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm font-semibold text-ink">
        <ArrowLeft size={18} /> {t('back')}
      </button>

      <Card className="p-5">
        <div className="flex items-center gap-3">
          <Avatar name={customer.name} size={52} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-2xl font-bold leading-tight">{customer.name}</h1>
            <div className="text-xs text-muted">
              {[customer.phone, LANGS.find((l) => l.code === customer.lang)?.label].filter(Boolean).join(' · ')}
            </div>
          </div>
          <button onClick={() => setEdit(true)} className="rounded-full p-2 text-muted hover:bg-ink-50" aria-label={t('edit')}>
            <PencilLine size={18} />
          </button>
        </div>
        <div className={`mt-4 rounded-2xl p-4 ${due ? 'bg-due-50' : 'bg-paid-50'}`}>
          <div className="text-sm text-muted">{due ? t('cust.balance') : t('cust.settled')}</div>
          <Money value={stats.balance} className="font-display text-4xl font-extrabold" />
          {due && (
            <div className={`mt-1 text-xs ${stats.waitingDays >= 15 ? 'font-semibold text-due' : 'text-muted'}`}>
              {t('cust.waiting', { n: stats.waitingDays })}
              {stats.lastReminder && ` · ${t('cust.reminded', { when: ago(t, Math.floor((Date.now() - new Date(stats.lastReminder).getTime()) / 86_400_000)) })}`}
            </div>
          )}
        </div>
        {due && (
          <Button variant="whatsapp" size="lg" className="mt-4 w-full" onClick={() => setRemind(true)}>
            <WhatsAppIcon /> {t('cust.remind')}
          </Button>
        )}
        <div className={`mt-2 grid gap-2 ${due ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {due && (
            <ActionTile onClick={() => setQr(true)} label={t('cust.qr')}>
              <QrCode size={22} className="text-ink" />
            </ActionTile>
          )}
          <ActionTile onClick={() => setEntrySheet({ type: 'payment' })} label={t('cust.recordPay')}>
            <Minus size={22} className="text-paid" />
          </ActionTile>
          <ActionTile onClick={() => setEntrySheet({ type: 'credit' })} label={t('cust.addUdhaar')}>
            <Plus size={22} className="text-due" />
          </ActionTile>
        </div>
      </Card>

      <section>
        <h2 className="mb-2 px-1 font-display text-xl font-bold">{t('cust.ledger')}</h2>
        <Card className="divide-y divide-rule overflow-hidden">
          {rows.length === 0 && <p className="p-5 text-center text-sm text-muted">{t('cust.noEntries')}</p>}
          {rows.map(({ entry, balanceAfter }) => (
            <LedgerRow key={entry.id} entry={entry} balanceAfter={balanceAfter} lang={lang} />
          ))}
        </Card>
      </section>

      <ManualEntrySheet open={!!entrySheet} onClose={() => setEntrySheet(null)} customerId={customer.id} type={entrySheet?.type} amount={entrySheet?.amount} />
      {shop && <RemindSheet open={remind} onClose={() => setRemind(false)} customerId={customer.id} amount={stats.balance} />}
      {shop && (
        <QrSheet
          open={qr}
          onClose={() => setQr(false)}
          amount={stats.balance}
          upi={upiLink({ pa: shop.upiId, pn: shop.name, am: stats.balance, tn: `${customer.name.split(' ')[0]} khata` })}
          onPaid={() => {
            setQr(false)
            setEntrySheet({ type: 'payment', amount: stats.balance })
          }}
        />
      )}
      <EditCustomerSheet open={edit} onClose={() => setEdit(false)} customerId={customer.id} />
    </div>
  )
}

function ActionTile({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center justify-center gap-1 rounded-xl bg-white px-2 py-3 text-xs font-semibold text-ink-900 ring-1 ring-ink-100 transition hover:bg-ink-50 active:scale-[0.98]">
      {children}
      <span className="text-center leading-tight">{label}</span>
    </button>
  )
}

function LedgerRow({ entry, balanceAfter, lang }: { entry: Entry; balanceAfter: number; lang: Lang }) {
  const { t } = useT()
  const Icon = SOURCE_ICON[entry.source]
  const credit = entry.type === 'credit'
  return (
    <div className="group flex min-h-12 items-start gap-3 px-4 py-2.5">
      <div className="w-12 shrink-0 pt-0.5 text-xs font-medium text-muted">{prettyDate(entry.date, lang)}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-sm font-semibold">
          {credit ? t('udhaar') : t('paid')}
          <Icon size={12} className="text-ink-200" aria-label={entry.source} />
        </div>
        {entry.items.length > 0 && <div className="text-xs leading-snug text-muted">{entry.items.map((i) => [i.name, i.qty].filter(Boolean).join(' ')).join(', ')}</div>}
        {entry.note && <div className="text-xs text-muted">{entry.note}</div>}
      </div>
      <div className="text-right">
        <div className={`num text-sm font-bold ${credit ? 'text-due' : 'text-paid'}`}>
          {credit ? '+' : '−'}
          {rupees(entry.amount)}
        </div>
        <div className="num text-[11px] text-muted">= {rupees(balanceAfter)}</div>
      </div>
      <button
        onClick={() => {
          if (confirm(`${t('delete')}: ${credit ? t('udhaar') : t('paid')} ${rupees(entry.amount)}?`)) actions.deleteEntry(entry.id)
        }}
        className="rounded p-1 text-ink-200 opacity-60 hover:text-due group-hover:opacity-100"
        aria-label={t('delete')}
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}

function RemindSheet({ open, onClose, customerId, amount }: { open: boolean; onClose: () => void; customerId: string; amount: number }) {
  const { customers, shop } = useAppState()
  const { t } = useT()
  const customer = customers.find((c) => c.id === customerId)!
  const [lang, setLang] = useState<Lang>(customer.lang)
  useEffect(() => setLang(customer.lang), [customer.lang, open])
  if (!shop) return null
  const link = payPageLink(window.location.origin, shop, customer, amount)
  const text = reminderText(lang, { name: customer.name, shop: shop.name, amount, link })

  const record = (channel: 'whatsapp' | 'share') => {
    actions.addReminder({ customerId, amount, channel })
    if (lang !== customer.lang) actions.updateCustomer(customerId, { lang })
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('cust.remind')}>
      <div className="space-y-4">
        <div className="flex gap-2">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${lang === l.code ? 'bg-ink text-white' : 'bg-ink-50 text-ink'}`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <div>
          <div className="mb-1.5 text-sm font-medium text-muted">{t('cust.reminderPreview')}</div>
          <div className="whitespace-pre-line break-words rounded-2xl rounded-tl-sm bg-[#DCF8C6] p-3.5 text-[15px] leading-relaxed text-ink-900">{text}</div>
        </div>
        <a
          href={whatsappLink(text, customer.phone)}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            record('whatsapp')
            onClose()
          }}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#1FAF54] font-semibold text-white"
        >
          <WhatsAppIcon /> {t('cust.openWhatsapp')}
        </a>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard?.writeText(text)
              record('share')
              toast(t('cust.copied'))
            }}
          >
            <Copy size={16} /> {t('cust.copy')}
          </Button>
          <Button
            variant="secondary"
            disabled={!('share' in navigator)}
            onClick={async () => {
              try {
                await navigator.share({ text })
                record('share')
                onClose()
              } catch {
                /* user cancelled */
              }
            }}
          >
            <Share2 size={16} /> {t('cust.share')}
          </Button>
        </div>
      </div>
    </Sheet>
  )
}

function QrSheet({ open, onClose, amount, upi, onPaid }: { open: boolean; onClose: () => void; amount: number; upi: string; onPaid: () => void }) {
  const { t } = useT()
  const [img, setImg] = useState('')
  useEffect(() => {
    if (open) QRCode.toDataURL(upi, { margin: 1, width: 560, color: { dark: '#0E1440', light: '#FFFFFF' } }).then(setImg)
  }, [open, upi])
  return (
    <Sheet open={open} onClose={onClose} title={t('cust.qr')}>
      <div className="space-y-4 text-center">
        <div className="num font-display text-4xl font-extrabold text-ink-900">{rupees(amount)}</div>
        {img && <img src={img} alt={`UPI QR for ${rupees(amount)}`} className="mx-auto w-64 rounded-xl ring-1 ring-ink-100" />}
        <p className="text-sm text-muted">{t('cust.qrHint')}</p>
        <Button size="lg" className="w-full bg-paid hover:bg-paid/90" onClick={onPaid}>
          {t('cust.paidInFull', { amt: rupees(amount) })}
        </Button>
      </div>
    </Sheet>
  )
}

function EditCustomerSheet({ open, onClose, customerId }: { open: boolean; onClose: () => void; customerId: string }) {
  const { customers } = useAppState()
  const { t } = useT()
  const nav = useNavigate()
  const c = customers.find((x) => x.id === customerId)!
  const [name, setName] = useState(c.name)
  const [phone, setPhone] = useState(c.phone ?? '')
  const [lang, setLang] = useState<Lang>(c.lang)
  useEffect(() => {
    if (open) {
      setName(c.name)
      setPhone(c.phone ?? '')
      setLang(c.lang)
    }
  }, [open, c])
  return (
    <Sheet open={open} onClose={onClose} title={t('edit')}>
      <div className="space-y-4">
        <Field label={t('cust.name')}>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t('cust.phone')}>
          <input className={inputCls} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98xxxxxxxx" />
        </Field>
        <Field label={t('cust.lang')}>
          <select className={inputCls} value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            {LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
        <Button
          size="lg"
          className="w-full"
          disabled={!name.trim()}
          onClick={() => {
            actions.updateCustomer(customerId, { name: name.trim(), phone: phone.trim() || undefined, lang })
            onClose()
          }}
        >
          {t('save')}
        </Button>
        <Button
          variant="danger"
          className="w-full"
          onClick={() => {
            if (confirm(t('cust.deleteConfirm', { name: c.name }))) {
              actions.deleteCustomer(customerId)
              nav('/customers', { replace: true })
            }
          }}
        >
          <Trash2 size={16} /> {t('cust.delete')}
        </Button>
      </div>
    </Sheet>
  )
}

import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Search, UserPlus } from 'lucide-react'
import { actions, useAppState } from '../lib/store'
import { useT } from '../lib/i18n'
import { statsFor } from '../lib/ledger'
import { Avatar, Button, Card, Field, Money, Sheet, inputCls } from '../components/ui'
import { LANGS } from '../lib/i18n'
import type { Lang } from '../lib/types'

export default function Customers() {
  const { customers, entries, reminders } = useAppState()
  const { t, lang } = useT()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const stats = useMemo(
    () => statsFor(customers, entries, reminders).sort((a, b) => b.balance - a.balance || a.customer.name.localeCompare(b.customer.name)),
    [customers, entries, reminders],
  )
  const shown = stats.filter((s) => s.customer.name.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">{t('cust.title')}</h1>
        <Button variant="secondary" onClick={() => setAdding(true)}>
          <UserPlus size={18} /> {t('cust.add')}
        </Button>
      </div>
      <div className="relative">
        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input className={`${inputCls} pl-10`} placeholder={t('cust.search')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Card className="divide-y divide-ink-50">
        {shown.length === 0 && <p className="p-5 text-center text-sm text-muted">{customers.length ? '—' : t('home.empty')}</p>}
        {shown.map((s) => (
          <Link key={s.customer.id} to={`/c/${s.customer.id}`} className="flex items-center gap-3 p-3.5 hover:bg-ink-50/60">
            <Avatar name={s.customer.name} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{s.customer.name}</div>
              <div className="text-xs text-muted">
                {s.balance > 0 ? t('cust.waiting', { n: s.waitingDays }) : t('cust.settled')} · {LANGS.find((l) => l.code === s.customer.lang)?.label}
              </div>
            </div>
            {s.balance > 0 ? <Money value={s.balance} className="text-lg" /> : <span className="rounded-full bg-paid-50 px-2.5 py-1 text-xs font-semibold text-paid">{t('cust.settled')}</span>}
            <ChevronRight size={18} className="text-ink-200" />
          </Link>
        ))}
      </Card>
      <AddCustomerSheet
        open={adding}
        onClose={() => setAdding(false)}
        defaultLang={lang}
        onCreated={(id) => {
          setAdding(false)
          nav(`/c/${id}`)
        }}
      />
    </div>
  )
}

function AddCustomerSheet({ open, onClose, onCreated, defaultLang }: { open: boolean; onClose: () => void; onCreated: (id: string) => void; defaultLang: Lang }) {
  const { t } = useT()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [lang, setLang] = useState<Lang>(defaultLang)
  return (
    <Sheet open={open} onClose={onClose} title={t('cust.add')}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          const c = actions.addCustomer({ name, phone, lang })
          setName('')
          setPhone('')
          onCreated(c.id)
        }}
      >
        <Field label={t('cust.name')}>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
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
        <Button size="lg" className="w-full" type="submit" disabled={!name.trim()}>
          {t('save')}
        </Button>
      </form>
    </Sheet>
  )
}

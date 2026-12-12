import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Camera, ChevronRight, Mic, TrendingDown, TrendingUp } from 'lucide-react'
import { useAppState } from '../lib/store'
import { ago, useT } from '../lib/i18n'
import { chaseList, lastNDays, statsFor, totals } from '../lib/ledger'
import { prettyDate, rupees } from '../lib/format'
import { Avatar, Card, Money } from '../components/ui'

export default function Home() {
  const { customers, entries, reminders } = useAppState()
  const { t, lang } = useT()
  const nav = useNavigate()
  const stats = useMemo(() => statsFor(customers, entries, reminders), [customers, entries, reminders])
  const sum = useMemo(() => totals(stats, entries), [stats, entries])
  const chase = useMemo(() => chaseList(stats), [stats])
  const week = useMemo(() => lastNDays(entries), [entries])
  const peak = Math.max(1, ...week.map((d) => Math.max(d.credit, d.payment)))

  return (
    <div className="space-y-4 p-4">
      <Card className="overflow-hidden">
        <div className="bg-ink px-5 pb-6 pt-4 text-white">
          <div className="text-sm text-ink-200">{t('home.toCollect')}</div>
          <div className="num font-display text-5xl font-extrabold leading-none tracking-tight">{rupees(sum.toCollect)}</div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-ink-800 px-2.5 py-1">{t('home.fromCustomers', { n: sum.withDues })}</span>
            {sum.overdue > 0 && <span className="rounded-full bg-due px-2.5 py-1 font-semibold">{t('home.overdue', { n: sum.overdue })}</span>}
          </div>
        </div>
        <div className="grid grid-cols-2 divide-x divide-ink-100">
          <div className="p-4">
            <div className="flex items-center gap-1 text-xs text-muted">
              <TrendingDown size={14} className="text-paid" /> {t('home.collectedWeek')}
            </div>
            <Money value={sum.collectedWeek} tone="paid" className="text-xl" />
          </div>
          <div className="p-4">
            <div className="flex items-center gap-1 text-xs text-muted">
              <TrendingUp size={14} className="text-due" /> {t('home.creditWeek')}
            </div>
            <Money value={sum.creditWeek} tone="due" className="text-xl" />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => nav('/scan')} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm transition active:scale-[0.98]">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink text-white">
            <Camera size={22} />
          </span>
          <span className="font-display text-base font-bold leading-tight">{t('add.scan')}</span>
        </button>
        <button onClick={() => nav('/voice')} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm transition active:scale-[0.98]">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-marigold text-ink-900">
            <Mic size={22} />
          </span>
          <span className="font-display text-base font-bold leading-tight">{t('add.voice')}</span>
        </button>
      </div>

      <section>
        <div className="mb-2 flex items-end justify-between px-1">
          <div>
            <h2 className="font-display text-xl font-bold">{t('home.chaseToday')}</h2>
            <p className="text-xs text-muted">{t('home.chaseHint')}</p>
          </div>
          <Link to="/customers" className="text-sm font-semibold text-ink">
            {t('home.seeAll')}
          </Link>
        </div>
        <Card className="divide-y divide-ink-50">
          {customers.length === 0 && <p className="p-5 text-center text-sm text-muted">{t('home.empty')}</p>}
          {customers.length > 0 && chase.length === 0 && <p className="p-5 text-center text-sm text-muted">{t('home.allClear')}</p>}
          {chase.map((s) => (
            <Link key={s.customer.id} to={`/c/${s.customer.id}`} className="flex items-center gap-3 p-3.5 hover:bg-ink-50/60">
              <Avatar name={s.customer.name} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{s.customer.name}</div>
                <div className={`text-xs ${s.waitingDays >= 15 ? 'font-semibold text-due' : 'text-muted'}`}>
                  {t('cust.waiting', { n: s.waitingDays })}
                  {s.lastReminder && <span className="font-normal text-muted"> · {t('cust.reminded', { when: ago(t, daysSince(s.lastReminder)) })}</span>}
                </div>
              </div>
              <Money value={s.balance} className="text-lg" />
              <ChevronRight size={18} className="text-ink-200" />
            </Link>
          ))}
        </Card>
      </section>

      <section>
        <h2 className="mb-2 px-1 font-display text-xl font-bold">{t('home.last7')}</h2>
        <Card className="p-4">
          <div className="flex h-32 items-end gap-2" role="img" aria-label={`${t('home.last7')}: ${t('udhaar')} vs ${t('paid')}`}>
            {week.map((d) => (
              <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-24 w-full items-end justify-center gap-0.5">
                  <div className="w-1/2 max-w-3 rounded-t bg-due/85" style={{ height: `${(d.credit / peak) * 100}%` }} title={`${t('udhaar')} ${rupees(d.credit)}`} />
                  <div className="w-1/2 max-w-3 rounded-t bg-paid/85" style={{ height: `${(d.payment / peak) * 100}%` }} title={`${t('paid')} ${rupees(d.payment)}`} />
                </div>
                <div className="text-[10px] text-muted">{prettyDate(d.date, lang).split(' ')[0]}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-due" /> {t('udhaar')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-paid" /> {t('paid')}
            </span>
          </div>
        </Card>
      </section>
    </div>
  )
}

function daysSince(isoTimestamp: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(isoTimestamp).getTime()) / 86_400_000))
}

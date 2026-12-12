import { useMemo, useState } from 'react'
import { AlertTriangle, Check, Sparkles, Trash2, UserPlus } from 'lucide-react'
import { actions, useAppState } from '../lib/store'
import { useT } from '../lib/i18n'
import { rupees, todayISO } from '../lib/format'
import { matchCustomer } from '../lib/match'
import type { EntryType, Item, ParseResult, Source } from '../lib/types'
import { Avatar, Button, Card, inputCls } from './ui'
import { TypeToggle } from './ManualEntry'

interface Draft {
  key: number
  customerId: string // existing id, or 'new'
  newName: string
  type: EntryType
  amount: string
  items: Item[]
  itemsText: string
  date: string
  confidence: number
}

const itemsToText = (items: Item[]) => items.map((i) => [i.name, i.qty].filter(Boolean).join(' ')).join(', ')

export function Review({ result, source, onSaved }: { result: ParseResult; source: Source; onSaved: (count: number) => void }) {
  const { customers } = useAppState()
  const { t } = useT()

  const initial = useMemo<Draft[]>(
    () =>
      result.entries.map((e, i) => {
        const byId = e.matchedCustomerId ? customers.find((c) => c.id === e.matchedCustomerId) : undefined
        const match = byId ?? matchCustomer(e.customerName, customers)
        return {
          key: i,
          customerId: match?.id ?? 'new',
          newName: e.customerName,
          type: e.type,
          amount: String(e.amount),
          items: e.items,
          itemsText: itemsToText(e.items),
          date: e.date ?? todayISO(),
          confidence: e.confidence,
        }
      }),
    // Only on a new result; customers created on save must not reshuffle the rows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [result],
  )
  const [rows, setRows] = useState<Draft[]>(initial)
  const update = (key: number, patch: Partial<Draft>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const valid = rows.filter((r) => Number(r.amount) > 0 && (r.customerId !== 'new' || r.newName.trim()))
  const total = (type: EntryType) => valid.filter((r) => r.type === type).reduce((s, r) => s + Number(r.amount), 0)

  function save() {
    const created = new Map<string, string>() // new name -> id, so two lines for "Selvam" make one customer
    const entries = valid.map((r) => {
      let customerId = r.customerId
      if (customerId === 'new') {
        const k = r.newName.trim().toLowerCase()
        customerId = created.get(k) ?? actions.addCustomer({ name: r.newName.trim() }).id
        created.set(k, customerId)
      }
      const textChanged = r.itemsText !== itemsToText(r.items)
      const items = r.type === 'payment' ? [] : textChanged ? r.itemsText.split(',').map((s) => ({ name: s.trim() })).filter((i) => i.name) : r.items
      return { customerId, type: r.type, amount: Math.round(Number(r.amount) * 100) / 100, items, note: null, date: r.date, source }
    })
    actions.addEntries(entries)
    onSaved(entries.length)
  }

  return (
    <div className="space-y-4">
      {result.transcript && (
        <Card className="p-4">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            <Sparkles size={14} className="text-marigold-600" />
            {source === 'voice' ? t('review.heard') : t('review.read')}
            {result.language && <span className="ml-auto rounded-full bg-ink-50 px-2 py-0.5 normal-case tracking-normal text-ink">{result.language}</span>}
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-800">{result.transcript}</p>
        </Card>
      )}

      {result.warnings.length > 0 && (
        <div className="flex gap-2 rounded-xl bg-marigold-50 p-3 text-sm text-ink-800">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-marigold-600" />
          <div>{result.warnings.join(' ')}</div>
        </div>
      )}

      {rows.length === 0 ? (
        <Card className="p-6 text-center text-muted">{t('review.none')}</Card>
      ) : (
        <>
          <div className="flex items-baseline justify-between px-1">
            <h2 className="font-display text-xl font-bold">{t('review.found', { n: rows.length })}</h2>
            <span className="num text-sm text-muted">
              <span className="text-due">+{rupees(total('credit'))}</span> · <span className="text-paid">−{rupees(total('payment'))}</span>
            </span>
          </div>
          {rows.map((r) => {
            const c = customers.find((x) => x.id === r.customerId)
            const low = r.confidence < 0.7
            return (
              <Card key={r.key} className={`space-y-3 p-4 ${low ? 'ring-2 ring-marigold' : ''}`}>
                <div className="flex items-center gap-3">
                  <Avatar name={c?.name ?? r.newName ?? '?'} size={36} />
                  <div className="min-w-0 flex-1">
                    <select
                      className="w-full truncate bg-transparent font-semibold text-ink-900 outline-none"
                      value={r.customerId}
                      onChange={(e) => update(r.key, { customerId: e.target.value })}
                      aria-label={t('review.customer')}
                    >
                      <option value="new">
                        + {t('review.newCustomer')}: {r.newName}
                      </option>
                      {customers.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1 text-xs text-muted">
                      {r.customerId === 'new' ? (
                        <>
                          <UserPlus size={12} /> {t('review.newCustomer')}
                        </>
                      ) : (
                        <>
                          <Check size={12} className="text-paid" /> “{r.newName}”
                        </>
                      )}
                      {low && <span className="ml-auto rounded-full bg-marigold-50 px-2 py-0.5 font-semibold text-marigold-600">{t('review.check')}</span>}
                    </div>
                  </div>
                  <button onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} className="rounded-full p-2 text-muted hover:bg-due-50 hover:text-due" aria-label={t('remove')}>
                    <Trash2 size={18} />
                  </button>
                </div>
                {r.customerId === 'new' && (
                  <input className={inputCls} value={r.newName} onChange={(e) => update(r.key, { newName: e.target.value })} aria-label={t('cust.name')} />
                )}
                <div className="grid grid-cols-[1fr_8rem] gap-2">
                  <TypeToggle value={r.type} onChange={(v) => update(r.key, { type: v })} />
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">₹</span>
                    <input
                      className={`${inputCls} num h-12 pl-7 text-lg font-semibold`}
                      inputMode="decimal"
                      value={r.amount}
                      onChange={(e) => update(r.key, { amount: e.target.value.replace(/[^\d.]/g, '') })}
                      aria-label={t('amount')}
                    />
                  </div>
                </div>
                {r.type === 'credit' && (
                  <input className={`${inputCls} h-10 text-sm`} value={r.itemsText} onChange={(e) => update(r.key, { itemsText: e.target.value })} placeholder={t('items')} aria-label={t('items')} />
                )}
              </Card>
            )
          })}
          <div className="sticky bottom-24 z-10 pt-2">
            <Button size="lg" className="w-full shadow-lg" onClick={save} disabled={valid.length === 0}>
              <Check size={20} /> {t('review.save', { n: valid.length })}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

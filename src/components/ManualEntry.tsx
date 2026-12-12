import { useEffect, useState } from 'react'
import { actions, useAppState } from '../lib/store'
import { useT } from '../lib/i18n'
import { todayISO } from '../lib/format'
import { matchCustomer } from '../lib/match'
import type { EntryType } from '../lib/types'
import { Button, Field, Sheet, inputCls, toast } from './ui'

export function TypeToggle({ value, onChange }: { value: EntryType; onChange: (v: EntryType) => void }) {
  const { t } = useT()
  return (
    <div className="grid grid-cols-2 rounded-xl bg-ink-50 p-1" role="radiogroup">
      {(['credit', 'payment'] as const).map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`h-10 rounded-lg text-sm font-semibold transition ${
            value === v ? (v === 'credit' ? 'bg-due text-white' : 'bg-paid text-white') : 'text-muted'
          }`}
        >
          {v === 'credit' ? t('udhaar') : t('paid')}
        </button>
      ))}
    </div>
  )
}

export function ManualEntrySheet({
  open,
  onClose,
  customerId,
  type: presetType = 'credit',
  amount: presetAmount,
}: {
  open: boolean
  onClose: () => void
  customerId?: string
  type?: EntryType
  amount?: number
}) {
  const { customers } = useAppState()
  const { t } = useT()
  const [name, setName] = useState('')
  const [type, setType] = useState<EntryType>(presetType)
  const [amount, setAmount] = useState('')
  const [items, setItems] = useState('')
  const [date, setDate] = useState(todayISO())

  useEffect(() => {
    if (!open) return
    setName(customers.find((c) => c.id === customerId)?.name ?? '')
    setType(presetType)
    setAmount(presetAmount ? String(presetAmount) : '')
    setItems('')
    setDate(todayISO())
  }, [open, customerId, presetType, presetAmount]) // eslint-disable-line react-hooks/exhaustive-deps

  const amt = Number(amount)
  const valid = name.trim().length > 0 && amt > 0

  function save() {
    if (!valid) return
    const existing =
      customers.find((c) => c.id === customerId) ??
      customers.find((c) => c.name.toLowerCase() === name.trim().toLowerCase()) ??
      matchCustomer(name, customers)
    const c = existing ?? actions.addCustomer({ name })
    actions.addEntries([
      {
        customerId: c.id,
        type,
        amount: Math.round(amt * 100) / 100,
        items: type === 'credit' && items.trim() ? items.split(',').map((s) => ({ name: s.trim() })).filter((i) => i.name) : [],
        note: type === 'payment' && items.trim() ? items.trim() : null,
        date,
        source: 'manual',
      },
    ])
    toast(t('review.saved', { n: 1 }))
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={type === 'credit' ? t('cust.addUdhaar') : t('cust.recordPay')}>
      <div className="space-y-4">
        <TypeToggle value={type} onChange={setType} />
        <Field label={t('review.customer')}>
          <input className={inputCls} list="customer-names" value={name} onChange={(e) => setName(e.target.value)} disabled={!!customerId} autoFocus={!customerId} />
          <datalist id="customer-names">
            {customers.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
        </Field>
        <Field label={`${t('amount')} (₹)`}>
          <input className={`${inputCls} num text-xl font-semibold`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} autoFocus={!!customerId} />
        </Field>
        <Field label={type === 'credit' ? t('items') : t('note')} hint={type === 'credit' ? 'Rice 5 kg, Oil 1 L' : undefined}>
          <input className={inputCls} value={items} onChange={(e) => setItems(e.target.value)} />
        </Field>
        <Field label={t('date')}>
          <input type="date" className={inputCls} value={date} max={todayISO()} onChange={(e) => setDate(e.target.value || todayISO())} />
        </Field>
        <Button size="lg" className="w-full" onClick={save} disabled={!valid}>
          {t('save')}
        </Button>
      </div>
    </Sheet>
  )
}

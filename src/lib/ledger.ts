import type { Customer, Entry, Reminder } from './types'
import { addDays, daysBetween, todayISO } from './format'

export interface CustomerStats {
  customer: Customer
  balance: number
  totalCredit: number
  totalPaid: number
  lastPayment: string | null
  lastActivity: string | null
  waitingDays: number // days since the last payment (or since the first credit if they never paid)
  lastReminder: string | null
  score: number
}

export function statsFor(customers: Customer[], entries: Entry[], reminders: Reminder[], today = todayISO()): CustomerStats[] {
  const byCustomer = new Map<string, Entry[]>()
  for (const e of entries) {
    const list = byCustomer.get(e.customerId)
    if (list) list.push(e)
    else byCustomer.set(e.customerId, [e])
  }
  return customers.map((customer) => {
    const list = (byCustomer.get(customer.id) ?? []).slice().sort((a, b) => a.date.localeCompare(b.date))
    let totalCredit = 0
    let totalPaid = 0
    let lastPayment: string | null = null
    let firstCredit: string | null = null
    for (const e of list) {
      if (e.type === 'credit') {
        totalCredit += e.amount
        firstCredit ??= e.date
      } else {
        totalPaid += e.amount
        lastPayment = e.date
      }
    }
    const balance = Math.round((totalCredit - totalPaid) * 100) / 100
    const since = lastPayment ?? firstCredit
    const waitingDays = balance > 0 && since ? Math.max(0, daysBetween(since, today)) : 0
    const rem = reminders.filter((r) => r.customerId === customer.id).map((r) => r.at).sort()
    const lastReminder = rem.length ? rem[rem.length - 1] : null
    // Who to chase first: big dues that have waited long. A reminder sent in the last 2 days lowers priority.
    const recentlyReminded = lastReminder && daysBetween(lastReminder.slice(0, 10), today) < 2
    const score = balance > 0 ? balance * (1 + waitingDays / 15) * (recentlyReminded ? 0.3 : 1) : 0
    return {
      customer,
      balance,
      totalCredit,
      totalPaid,
      lastPayment,
      lastActivity: list.length ? list[list.length - 1].date : null,
      waitingDays,
      lastReminder,
      score,
    }
  })
}

export function chaseList(stats: CustomerStats[], limit = 5): CustomerStats[] {
  return stats
    .filter((s) => s.balance > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

export function totals(stats: CustomerStats[], entries: Entry[], today = todayISO()) {
  const weekStart = addDays(today, -6)
  const week = entries.filter((e) => e.date >= weekStart && e.date <= today)
  return {
    toCollect: stats.reduce((s, c) => s + Math.max(0, c.balance), 0),
    withDues: stats.filter((s) => s.balance > 0).length,
    overdue: stats.filter((s) => s.balance > 0 && s.waitingDays >= 15).length,
    collectedWeek: week.filter((e) => e.type === 'payment').reduce((s, e) => s + e.amount, 0),
    creditWeek: week.filter((e) => e.type === 'credit').reduce((s, e) => s + e.amount, 0),
  }
}

export function lastNDays(entries: Entry[], n = 7, today = todayISO()) {
  const days = Array.from({ length: n }, (_, i) => addDays(today, i - n + 1))
  return days.map((date) => ({
    date,
    credit: entries.filter((e) => e.date === date && e.type === 'credit').reduce((s, e) => s + e.amount, 0),
    payment: entries.filter((e) => e.date === date && e.type === 'payment').reduce((s, e) => s + e.amount, 0),
  }))
}

// Entries for one customer, newest first, each with the balance right after it.
export function ledgerFor(customerId: string, entries: Entry[]) {
  const list = entries
    .filter((e) => e.customerId === customerId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
  let running = 0
  const rows = list.map((e) => {
    running += e.type === 'credit' ? e.amount : -e.amount
    return { entry: e, balanceAfter: Math.round(running * 100) / 100 }
  })
  return rows.reverse()
}

export function toCSV(customers: Customer[], entries: Entry[]): string {
  const name = new Map(customers.map((c) => [c.id, c.name]))
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const rows = [['date', 'customer', 'type', 'amount', 'items', 'note', 'source']]
  for (const e of entries.slice().sort((a, b) => a.date.localeCompare(b.date))) {
    rows.push([
      e.date,
      name.get(e.customerId) ?? '',
      e.type === 'credit' ? 'udhaar' : 'paid',
      String(e.amount),
      e.items.map((i) => [i.name, i.qty].filter(Boolean).join(' ')).join('; '),
      e.note ?? '',
      e.source,
    ])
  }
  return rows.map((r) => r.map(esc).join(',')).join('\n')
}

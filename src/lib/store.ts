import { useSyncExternalStore } from 'react'
import type { Customer, Entry, Lang, Reminder, Shop, State } from './types'
import { buildDemo } from './demo'

const KEY = 'khatalens:v1'
const EMPTY: State = { shop: null, customers: [], entries: [], reminders: [], uiLang: 'en' }

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...EMPTY, ...(JSON.parse(raw) as Partial<State>) }
  } catch {
    /* corrupted storage: start fresh */
  }
  return EMPTY
}

let state: State = load()
const listeners = new Set<() => void>()

function commit(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  listeners.forEach((l) => l())
}

// Keep two open tabs in step.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load()
    listeners.forEach((l) => l())
  }
})

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useAppState(): State {
  return useSyncExternalStore(subscribe, () => state)
}

export function getState(): State {
  return state
}

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10)

export const actions = {
  setShop(shop: Shop) {
    commit({ ...state, shop })
  },
  setUiLang(uiLang: Lang) {
    commit({ ...state, uiLang })
  },
  addCustomer(input: { name: string; phone?: string; lang?: Lang }): Customer {
    const c: Customer = {
      id: uid(),
      name: input.name.trim(),
      phone: input.phone?.trim() || undefined,
      lang: input.lang ?? state.uiLang,
      createdAt: new Date().toISOString(),
    }
    commit({ ...state, customers: [...state.customers, c] })
    return c
  },
  updateCustomer(id: string, patch: Partial<Omit<Customer, 'id'>>) {
    commit({ ...state, customers: state.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) })
  },
  deleteCustomer(id: string) {
    commit({
      ...state,
      customers: state.customers.filter((c) => c.id !== id),
      entries: state.entries.filter((e) => e.customerId !== id),
      reminders: state.reminders.filter((r) => r.customerId !== id),
    })
  },
  addEntries(input: Omit<Entry, 'id' | 'createdAt'>[]) {
    const now = new Date().toISOString()
    const created = input.map((e) => ({ ...e, id: uid(), createdAt: now }))
    commit({ ...state, entries: [...state.entries, ...created] })
    return created
  },
  updateEntry(id: string, patch: Partial<Omit<Entry, 'id'>>) {
    commit({ ...state, entries: state.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) })
  },
  deleteEntry(id: string) {
    commit({ ...state, entries: state.entries.filter((e) => e.id !== id) })
  },
  addReminder(r: Omit<Reminder, 'id' | 'at'>) {
    commit({ ...state, reminders: [...state.reminders, { ...r, id: uid(), at: new Date().toISOString() }] })
  },
  loadDemo() {
    commit({ ...buildDemo(), uiLang: state.uiLang })
  },
  importBackup(data: unknown) {
    const d = data as Partial<State>
    if (!d || !Array.isArray(d.customers) || !Array.isArray(d.entries)) throw new Error('Not a KhataLens backup file')
    commit({ ...EMPTY, ...d, uiLang: d.uiLang ?? state.uiLang })
  },
  reset() {
    commit({ ...EMPTY, uiLang: state.uiLang })
  },
}

export type Lang = 'en' | 'ta' | 'hi'
export type EntryType = 'credit' | 'payment'
export type Source = 'photo' | 'voice' | 'text' | 'manual' | 'demo'

export interface Shop {
  name: string
  owner: string
  upiId: string
  city?: string
  isDemo?: boolean
}

export interface Customer {
  id: string
  name: string
  phone?: string
  lang: Lang
  createdAt: string
}

export interface Item {
  name: string
  qty?: string | null
  price?: number | null
}

export interface Entry {
  id: string
  customerId: string
  type: EntryType
  amount: number
  items: Item[]
  note?: string | null
  date: string // YYYY-MM-DD
  source: Source
  createdAt: string
}

export interface Reminder {
  id: string
  customerId: string
  amount: number
  at: string // ISO timestamp
  channel: 'whatsapp' | 'share' | 'qr'
}

export interface State {
  shop: Shop | null
  customers: Customer[]
  entries: Entry[]
  reminders: Reminder[]
  uiLang: Lang
}

// What /api/parse returns for one line of the khata.
export interface ParsedEntry {
  customerName: string
  matchedCustomerId: string | null
  type: EntryType
  amount: number
  items: Item[]
  date: string | null
  note: string | null
  confidence: number
}

export interface ParseResult {
  language: string
  transcript: string
  entries: ParsedEntry[]
  warnings: string[]
  model: string
}

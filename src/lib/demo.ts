import type { Customer, Entry, Item, Lang, State } from './types'
import { addDays, todayISO } from './format'

// A believable Thanjavur kirana store, with dates relative to today so the demo never looks stale.
type Row = [daysAgo: number, type: 'c' | 'p', amount: number, items?: [string, string, number][]]

const PEOPLE: { name: string; lang: Lang; rows: Row[] }[] = [
  {
    name: 'Fathima Begum',
    lang: 'ta',
    rows: [
      [52, 'c', 640, [['Ponni rice', '5 kg', 310], ['Toor dal', '1 kg', 150], ['Groundnut oil', '1 L', 180]]],
      [38, 'p', 600],
      [33, 'c', 720, [['Basmati rice', '2 kg', 260], ['Chicken masala', '2 pkt', 90], ['Sugar', '2 kg', 90], ['Tea powder', '500 g', 280]]],
      [24, 'c', 845, [['Atta', '5 kg', 265], ['Groundnut oil', '2 L', 360], ['Urad dal', '1 kg', 140], ['Soap', '4', 80]]],
      [12, 'c', 585, [['Ponni rice', '5 kg', 310], ['Aavin milk', '10 pkt', 275]]],
    ],
  },
  {
    name: 'Anwar Basha',
    lang: 'ta',
    rows: [
      [40, 'c', 980, [['Ponni rice', '10 kg', 620], ['Groundnut oil', '2 L', 360]]],
      [27, 'p', 700],
      [21, 'c', 860, [['Atta', '10 kg', 520], ['Sugar', '3 kg', 135], ['Tea powder', '250 g', 140], ['Detergent', '1 kg', 65]]],
      [9, 'c', 640, [['Toor dal', '2 kg', 300], ['Ghee', '500 ml', 340]]],
    ],
  },
  {
    name: 'Ravi Kumar',
    lang: 'ta',
    rows: [
      [45, 'c', 540, [['Ponni rice', '5 kg', 310], ['Sambar powder', '200 g', 70], ['Groundnut oil', '1 L', 160]]],
      [23, 'p', 540],
      [20, 'c', 380, [['Aavin milk', '8 pkt', 220], ['Bread', '2', 80], ['Eggs', '12', 80]]],
      [11, 'c', 460, [['Toor dal', '1 kg', 150], ['Coconut', '3', 90], ['Groundnut oil', '1 L', 180], ['Onion', '1 kg', 40]]],
      [4, 'c', 400, [['Ponni rice', '5 kg', 310], ['Sugar', '2 kg', 90]]],
    ],
  },
  {
    name: 'Lakshmi Narayanan',
    lang: 'ta',
    rows: [
      [30, 'c', 920, [['Ponni rice', '10 kg', 620], ['Urad dal', '1 kg', 140], ['Gingelly oil', '1 L', 160]]],
      [18, 'c', 440, [['Aavin milk', '10 pkt', 275], ['Coffee powder', '200 g', 165]]],
      [4, 'p', 500],
    ],
  },
  {
    name: 'Priya Sharma',
    lang: 'hi',
    rows: [
      [26, 'c', 610, [['Atta', '10 kg', 520], ['Salt', '1 kg', 25], ['Haldi', '100 g', 65]]],
      [16, 'p', 400],
      [9, 'c', 330, [['Toor dal', '1 kg', 150], ['Mustard oil', '1 L', 180]]],
    ],
  },
  {
    name: 'Karthik S',
    lang: 'en',
    rows: [
      [15, 'c', 190, [['Maggi', '4', 60], ['Biscuits', '3', 60], ['Aavin milk', '2 pkt', 70]]],
      [8, 'c', 120, [['Bread', '1', 40], ['Peanut butter', '1', 80]]],
      [1, 'c', 90, [['Maggi', '2', 30], ['Aavin milk', '2 pkt', 60]]],
    ],
  },
  {
    name: 'Meena Akka',
    lang: 'ta',
    rows: [
      [6, 'c', 265, [['Ponni rice', '2 kg', 130], ['Tomato', '1 kg', 40], ['Coriander', '1', 10], ['Aavin milk', '3 pkt', 85]]],
      [3, 'p', 170],
      [0, 'p', 50],
    ],
  },
  {
    name: 'Suresh Babu',
    lang: 'ta',
    rows: [
      [22, 'c', 760, [['Ponni rice', '10 kg', 620], ['Sugar', '3 kg', 140]]],
      [14, 'c', 310, [['Toor dal', '1 kg', 150], ['Groundnut oil', '1 L', 160]]],
      [5, 'p', 1070],
      [2, 'c', 210, [['Sugar', '2 kg', 90], ['Tea powder', '250 g', 120]]],
    ],
  },
]

export function buildDemo(today = todayISO()): Omit<State, 'uiLang'> {
  const customers: Customer[] = []
  const entries: Entry[] = []
  const created = new Date().toISOString()
  PEOPLE.forEach((p, i) => {
    const id = `demo${i + 1}`
    customers.push({ id, name: p.name, lang: p.lang, createdAt: created })
    p.rows.forEach(([ago, t, amount, items], j) => {
      if (amount <= 0) return
      entries.push({
        id: `${id}e${j}`,
        customerId: id,
        type: t === 'c' ? 'credit' : 'payment',
        amount,
        items: (items ?? []).map(([name, qty, price]): Item => ({ name, qty, price })),
        date: addDays(today, -ago),
        source: 'demo',
        createdAt: created,
      })
    })
  })
  return {
    shop: { name: 'Murugan Stores', owner: 'Murugan', upiId: 'muruganstores.demo@okaxis', city: 'Thanjavur', isDemo: true },
    customers,
    entries,
    reminders: [],
  }
}

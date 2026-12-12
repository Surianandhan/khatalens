import type { Customer } from './types'

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

function lev(a: string, b: string): number {
  if (a === b) return 0
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      diag = tmp
    }
  }
  return prev[b.length]
}

const sim = (a: string, b: string) => 1 - lev(a, b) / Math.max(a.length, b.length, 1)

// Finds the existing customer a name from the khata most likely refers to.
// "Ravi" matches "Ravi Kumar", "Fatima" matches "Fathima Begum". Returns null when unsure or ambiguous.
// Gemini also matches transliterations server-side; this is the offline fallback.
export function matchCustomer(name: string, customers: Customer[]): Customer | null {
  const n = norm(name)
  if (!n) return null
  const scored = customers
    .map((c) => {
      const full = norm(c.name)
      const first = full.split(' ')[0]
      const nFirst = n.split(' ')[0]
      const score = Math.max(sim(n, full), sim(nFirst, first) * (n.includes(' ') ? 0.9 : 0.95), full.startsWith(n + ' ') ? 0.97 : 0)
      return { c, score }
    })
    .sort((a, b) => b.score - a.score)
  const best = scored[0]
  if (!best || best.score < 0.78) return null
  const second = scored[1]
  if (second && best.score - second.score < 0.05) return null
  return best.c
}

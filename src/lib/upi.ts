import type { Customer, Lang, Shop } from './types'
import { rupees, prettyDate, todayISO } from './format'

// Built by hand: some UPI apps choke on "%40" in the VPA or "+" for spaces, which URLSearchParams produces.
export function upiLink(p: { pa: string; pn: string; am?: number; tn?: string }): string {
  const enc = (v: string) => encodeURIComponent(v).replace(/%40/g, '@')
  const parts = [`pa=${enc(p.pa.trim())}`, `pn=${enc(p.pn)}`, 'cu=INR']
  if (p.am && p.am > 0) parts.push(`am=${p.am.toFixed(2)}`)
  if (p.tn) parts.push(`tn=${enc(p.tn.slice(0, 50))}`)
  return `upi://pay?${parts.join('&')}`
}

// A normal https link that opens our pay page; WhatsApp makes https links tappable, not upi:// ones.
export function payPageLink(origin: string, shop: Shop, customer: Customer, amount: number): string {
  const q = new URLSearchParams({ pa: shop.upiId, pn: shop.name, am: String(amount), c: customer.name.split(' ')[0] })
  if (shop.isDemo) q.set('demo', '1')
  return `${origin}/pay?${q.toString().replace(/%40/g, '@')}`
}

export function isValidUpi(id: string): boolean {
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/.test(id.trim())
}

export function reminderText(lang: Lang, p: { name: string; shop: string; amount: number; link: string }): string {
  const first = p.name.split(' ')[0]
  const amt = rupees(p.amount)
  const date = prettyDate(todayISO(), lang)
  switch (lang) {
    case 'ta':
      return `வணக்கம் ${first}, ${p.shop} கடையிலிருந்து ஒரு அன்பான நினைவூட்டல். ${date} வரை உங்கள் நிலுவைத் தொகை ${amt}. இந்த லிங்க் மூலம் UPI-ல் எளிதாகச் செலுத்தலாம்: ${p.link}\nநன்றி! 🙏`
    case 'hi':
      return `नमस्ते ${first} जी, ${p.shop} की ओर से एक छोटी सी याद। ${date} तक आपका बकाया ${amt} है। इस लिंक से UPI पर आसानी से भुगतान करें: ${p.link}\nधन्यवाद! 🙏`
    default:
      return `Hello ${first}, a gentle reminder from ${p.shop}. Your pending amount as of ${date} is ${amt}. Pay easily on UPI here: ${p.link}\nThank you! 🙏`
  }
}

export function whatsappLink(text: string, phone?: string): string {
  const digits = (phone ?? '').replace(/\D/g, '')
  const to = digits.length === 10 ? `91${digits}` : digits
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`
}

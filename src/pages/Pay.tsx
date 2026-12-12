import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { ShieldCheck, Smartphone } from 'lucide-react'
import { rupees } from '../lib/format'
import { isValidUpi, upiLink } from '../lib/upi'
import { Logo } from '../components/ui'

// Public page the customer opens from the WhatsApp reminder. Everything it needs is in the link,
// so it works without any account or server.
export default function Pay() {
  const [p] = useSearchParams()
  const pa = p.get('pa') ?? ''
  const pn = p.get('pn') ?? 'Shop'
  const am = Math.max(0, Number(p.get('am') ?? 0))
  const who = p.get('c') ?? ''
  const demo = p.get('demo') === '1'
  const valid = isValidUpi(pa) && am > 0
  const link = valid ? upiLink({ pa, pn, am, tn: `${who} khata`.trim() }) : ''
  const [qr, setQr] = useState('')
  const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent)

  useEffect(() => {
    if (link) QRCode.toDataURL(link, { margin: 1, width: 520, color: { dark: '#0E1440', light: '#FFFFFF' } }).then(setQr)
  }, [link])

  return (
    <div className="flex min-h-full items-center justify-center bg-ink p-4">
      <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="bg-ink-50 p-5 text-center">
          <div className="text-sm text-muted">{who ? `Hi ${who}, pay` : 'Pay'}</div>
          <div className="font-display text-2xl font-bold text-ink-900">{pn}</div>
          <div className="num mt-2 font-display text-5xl font-extrabold text-ink-900">{valid ? rupees(am) : '—'}</div>
        </div>
        {demo && (
          <div className="bg-marigold-50 px-5 py-2.5 text-center text-xs font-semibold text-marigold-600">Demo shop: this UPI ID is a placeholder. Please do not send money.</div>
        )}
        <div className="space-y-4 p-5">
          {!valid ? (
            <p className="text-center text-sm text-due">This payment link is incomplete. Please ask the shop for a new one.</p>
          ) : (
            <>
              {isMobile && (
                <a href={link} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-ink font-semibold text-white">
                  <Smartphone size={20} /> Pay with any UPI app
                </a>
              )}
              {qr && <img src={qr} alt={`UPI QR code to pay ${rupees(am)} to ${pn}`} className="mx-auto w-56 rounded-xl ring-1 ring-ink-100" />}
              <p className="text-center text-xs text-muted">GPay · PhonePe · Paytm · BHIM · any bank app. {isMobile ? 'Or scan the QR from another phone.' : 'Scan with your phone.'}</p>
              <div className="flex items-center justify-center gap-1.5 text-xs text-muted">
                <ShieldCheck size={14} className="text-paid" /> Paid directly to <span className="font-semibold text-ink-800">{pa}</span>
              </div>
            </>
          )}
        </div>
        <div className="flex items-center justify-center gap-2 border-t border-ink-50 py-3 text-xs text-muted">
          <Logo size={18} /> Sent with KhataLens
        </div>
      </div>
    </div>
  )
}

import { useEffect, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { avatarColor, initials, rupees } from '../lib/format'

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white"
      style={{ width: size, height: size, background: avatarColor(name), fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials(name)}
    </div>
  )
}

export function Money({ value, className = '', tone }: { value: number; className?: string; tone?: 'due' | 'paid' | 'plain' }) {
  const t = tone ?? (value > 0 ? 'due' : 'paid')
  const color = t === 'due' ? 'text-due' : t === 'paid' ? 'text-paid' : ''
  return <span className={`num font-semibold ${color} ${className}`}>{rupees(Math.abs(value))}</span>
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white shadow-[0_1px_2px_rgb(14_20_64/0.06),0_4px_16px_rgb(14_20_64/0.05)] ${className}`}>{children}</div>
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'whatsapp'; size?: 'md' | 'lg' }
export function Button({ variant = 'primary', size = 'md', className = '', ...rest }: BtnProps) {
  const v = {
    primary: 'bg-ink text-white hover:bg-ink-600 active:bg-ink-800',
    secondary: 'bg-white text-ink ring-1 ring-ink-100 hover:bg-ink-50',
    ghost: 'text-ink hover:bg-ink-50',
    danger: 'bg-white text-due ring-1 ring-due/30 hover:bg-due-50',
    whatsapp: 'bg-[#1FAF54] text-white hover:bg-[#199a49]',
  }[variant]
  const s = size === 'lg' ? 'h-14 px-5 text-base' : 'h-11 px-4 text-sm'
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${v} ${s} ${className}`}
      {...rest}
    />
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-ink-900/50" onClick={onClose} aria-label="Close" />
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink-900">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 text-muted hover:bg-ink-50" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'h-12 w-full rounded-xl border border-ink-100 bg-white px-3.5 text-base text-ink-900 outline-none placeholder:text-ink-200 focus:border-ink focus:ring-2 focus:ring-ink/15'

// Tiny global toast.
let pushToast: (msg: string) => void = () => {}
export const toast = (msg: string) => pushToast(msg)

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    pushToast = (m) => {
      setMsg(m)
      clearTimeout(timer)
      timer = setTimeout(() => setMsg(null), 2800)
    }
    return () => clearTimeout(timer)
  }, [])
  if (!msg) return null
  return (
    <div className="toast fixed bottom-24 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 rounded-full bg-ink-900 px-5 py-3 text-sm font-medium text-white shadow-lg" role="status">
      {msg}
    </div>
  )
}

export function WhatsAppIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.38 9.38 0 0 1-1.44-5.01c0-5.19 4.23-9.42 9.43-9.42a9.37 9.37 0 0 1 6.67 2.77 9.36 9.36 0 0 1 2.76 6.66c0 5.2-4.23 9.42-9.43 9.42zm8.02-17.44A11.27 11.27 0 0 0 12.05.75C5.8.75.7 5.84.7 12.1c0 2 .52 3.95 1.52 5.67L.6 23.25l5.6-1.47a11.3 11.3 0 0 0 5.84 1.6h.01c6.25 0 11.35-5.1 11.35-11.35 0-3.03-1.18-5.88-3.33-8.02z" />
    </svg>
  )
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect x="7.5" y="7.5" width="41" height="49" rx="7" fill="#FFFFFF" stroke="#1F2A6B" strokeWidth="3" />
      <path d="M16 20h24M16 28h24M16 36h14" stroke="#8E9AD6" strokeWidth="3" strokeLinecap="round" />
      <circle cx="42" cy="42" r="12" fill="#F2A900" stroke="#fff" strokeWidth="4" />
      <path d="M50.5 50.5 58 58" stroke="#F2A900" strokeWidth="6" strokeLinecap="round" />
      <text x="42" y="47.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="#1F2A6B" fontFamily="system-ui, sans-serif">₹</text>
    </svg>
  )
}

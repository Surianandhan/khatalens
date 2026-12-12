import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Keyboard, Mic, PencilLine } from 'lucide-react'
import { useT } from '../lib/i18n'
import { Sheet } from './ui'
import { ManualEntrySheet } from './ManualEntry'

export function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT()
  const nav = useNavigate()
  const [manual, setManual] = useState(false)
  const options = [
    { icon: Camera, label: t('add.scan'), hint: t('add.scanHint'), go: () => nav('/scan'), tone: 'bg-ink text-white' },
    { icon: Mic, label: t('add.voice'), hint: t('add.voiceHint'), go: () => nav('/voice'), tone: 'bg-marigold text-ink-900' },
    { icon: Keyboard, label: t('add.type'), hint: t('add.typeHint'), go: () => nav('/voice?mode=type'), tone: 'bg-ink-100 text-ink' },
    {
      icon: PencilLine,
      label: t('add.manual'),
      hint: t('add.manualHint'),
      go: () => {
        onClose()
        setManual(true)
      },
      tone: 'bg-ink-100 text-ink',
    },
  ]
  return (
    <>
      <Sheet open={open} onClose={onClose} title={t('add.title')}>
        <div className="grid grid-cols-2 gap-3">
          {options.map((o) => (
            <button key={o.label} onClick={o.go} className={`flex flex-col items-start gap-3 rounded-2xl p-4 text-left transition active:scale-[0.98] ${o.tone}`}>
              <o.icon size={28} />
              <span>
                <span className="block font-display text-lg font-bold leading-tight">{o.label}</span>
                <span className="mt-0.5 block text-xs opacity-80">{o.hint}</span>
              </span>
            </button>
          ))}
        </div>
      </Sheet>
      <ManualEntrySheet open={manual} onClose={() => setManual(false)} />
    </>
  )
}

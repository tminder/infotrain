// Datumsfeld im Format TT.MM.JJJJ, unabhängig von der Sprache des Browsers (D-035). Daneben ein Kalender-Knopf,
// der die Datumsauswahl des Browsers öffnet.
import { CalendarDays } from 'lucide-react'
import { useRef, useState } from 'react'
import { t } from '../i18n'
import { fromSwiss, toSwiss } from '../lib/dates'

type Props = { value: string; onChange: (iso: string) => void; max?: string; label: string }

export function DateField({ value, onChange, max, label }: Props) {
  const [text, setText] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const shown = text ?? toSwiss(value)
  const bad = text !== null && text.trim() !== '' && (!fromSwiss(text) || (!!max && fromSwiss(text)! > max))
  const commit = () => {
    const iso = text === null ? null : fromSwiss(text)
    if (iso && (!max || iso <= max)) onChange(iso)
    setText(null)
  }
  return (
    <span className={'date-field' + (bad ? ' bad' : '')}>
      <input
        inputMode="numeric"
        placeholder={t('datePlaceholder')}
        aria-label={label}
        aria-invalid={bad}
        value={shown}
        onChange={(e) => {
          setText(e.target.value)
          const iso = fromSwiss(e.target.value)
          if (iso && (!max || iso <= max)) onChange(iso)
        }}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
      />
      <button type="button" className="icon" aria-label={t('datePick')} title={t('datePick')} onClick={() => picker.current?.showPicker?.()}>
        <CalendarDays size={18} aria-hidden="true" />
      </button>
      <input
        ref={picker}
        type="date"
        className="date-native"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        max={max}
        onChange={(e) => {
          if (e.target.value) onChange(e.target.value)
          setText(null)
        }}
      />
    </span>
  )
}

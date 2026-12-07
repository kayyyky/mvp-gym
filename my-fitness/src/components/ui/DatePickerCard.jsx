import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'
import { formatDateLong } from '../../utils/date.js'

/**
 * Seletor de data em card retangular arredondado (Royal Liquid Glass) com ícone de calendário
 * e data legível por extenso (ex.: "6 de dezembro de 2026"), compatível com o picker nativo do iOS.
 */
export default function DatePickerCard({
  label = 'Data',
  value,
  onChange,
  onPrev,
  onNext,
  className = '',
}) {
  const inputRef = useRef(null)

  function openPicker() {
    try {
      inputRef.current?.showPicker?.()
    } catch {
      // Safari iOS abre o picker nativo diretamente pelo toque no input sobreposto
    }
  }

  return (
    <div
      className={`royal-glass flex items-center gap-2 rounded-card border-white/15 px-3.5 py-2.5 ${className}`}
    >
      {onPrev && (
        <button
          type="button"
          aria-label="Dia anterior"
          onClick={onPrev}
          className="royal-button-glass royal-pressable grid size-9 shrink-0 place-items-center rounded-full text-text"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
      )}

      <div className="relative flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-2xl">
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-primary/40 bg-primary/15 text-primary">
          <Calendar size={17} strokeWidth={1.9} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          {label && (
            <span className="block text-[11px] font-medium leading-tight text-muted">
              {label}
            </span>
          )}
          <span className="block truncate text-[15px] font-semibold leading-snug text-text">
            {formatDateLong(value)}
          </span>
        </div>
        {!onPrev && !onNext && (
          <ChevronDown size={16} className="shrink-0 text-muted" aria-hidden="true" />
        )}
        <input
          ref={inputRef}
          type="date"
          aria-label={label}
          value={value}
          onClick={openPicker}
          onChange={(event) => {
            if (event.target.value) onChange?.(event.target.value)
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      {onNext && (
        <button
          type="button"
          aria-label="Dia seguinte"
          onClick={onNext}
          className="royal-button-glass royal-pressable grid size-9 shrink-0 place-items-center rounded-full text-text"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

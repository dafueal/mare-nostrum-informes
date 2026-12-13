import { useEffect } from 'react'
import type { FieldDef } from '../schema'
import { formatDate } from '../normalize'
import {
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  MicIcon,
  RefreshIcon,
  SkipIcon,
  StopIcon,
} from './Icons'

interface DictationSheetProps {
  open: boolean
  field: FieldDef
  value: string
  interim: string
  listening: boolean
  error: string | null
  index: number
  total: number
  autoAdvance: boolean
  onClose: () => void
  onToggleMic: () => void
  onNext: () => void
  onSkip: () => void
  onRetry: () => void
  onToggleAutoAdvance: () => void
}

export function DictationSheet({
  open,
  field,
  value,
  interim,
  listening,
  error,
  index,
  total,
  autoAdvance,
  onClose,
  onToggleMic,
  onNext,
  onSkip,
  onRetry,
  onToggleAutoAdvance,
}: DictationSheetProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const rawShown = interim || value
  const shownValue =
    field.kind === 'date' && rawShown ? formatDate(rawShown) : rawShown
  const last = index >= total - 1

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`Dictar ${field.label}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-grab" />
        <header className="sheet-head">
          <div>
            <span className="sheet-kicker">
              Dictado · campo {index + 1} de {total}
            </span>
            <h2>{field.label}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar dictado">
            <CloseIcon />
          </button>
        </header>

        <div className="progress" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={i === index ? 'is-current' : i < index ? 'is-done' : ''} />
          ))}
        </div>

        <div className={`live-box ${listening ? 'is-live' : ''}`} aria-live="polite">
          <span className="live-label">
            {listening ? 'Te escucho…' : shownValue ? 'Texto actual' : 'Sin texto todavía'}
          </span>
          <p className={shownValue ? '' : 'is-empty'}>
            {shownValue || field.placeholder || 'Pulsa el micrófono y dicta el valor.'}
          </p>
        </div>

        {error ? <p className="notice notice-error">{error}</p> : null}

        <div className="mic-zone">
          <button
            type="button"
            className={`mic-big ${listening ? 'is-live' : ''}`}
            onClick={onToggleMic}
            aria-label={listening ? 'Detener dictado' : 'Empezar a dictar'}
          >
            {listening ? <StopIcon size={34} /> : <MicIcon size={38} />}
          </button>
          <span>{listening ? 'Habla ahora · toca para parar' : 'Toca y dicta'}</span>
        </div>

        <div className="sheet-actions">
          <button type="button" className="btn btn-ghost" onClick={onRetry}>
            <RefreshIcon size={17} />
            Repetir
          </button>
          <button type="button" className="btn btn-ghost" onClick={onSkip}>
            <SkipIcon size={17} />
            Saltar
          </button>
          <button type="button" className="btn btn-primary grow" onClick={onNext}>
            {last ? (
              <>
                Terminar <CheckIcon size={17} />
              </>
            ) : (
              <>
                Siguiente <ChevronRightIcon size={17} />
              </>
            )}
          </button>
        </div>

        <label className="switch">
          <input type="checkbox" checked={autoAdvance} onChange={onToggleAutoAdvance} />
          <span className="switch-track" aria-hidden="true" />
          <span>Avanzar automáticamente al dejar de hablar</span>
        </label>

        <p className="sheet-footnote">
          El dictado se detiene solo tras unos segundos de silencio y sustituye el
          contenido del campo. Puedes corregir cualquier valor escribiendo.
        </p>
      </section>
    </div>
  )
}

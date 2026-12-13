import { useEffect } from 'react'
import { FIELDS, type FieldId } from '../schema'
import { CheckIcon, CloseIcon, MicIcon, StopIcon, UndoIcon } from './Icons'

export interface CapturedLine {
  field: FieldId
  value: string
}

export interface CapturedChunk {
  id: number
  lines: CapturedLine[]
}

interface FreeDictationSheetProps {
  open: boolean
  listening: boolean
  interim: string
  error: string | null
  activeField: FieldId | null
  captured: CapturedChunk[]
  onClose: () => void
  onToggleMic: () => void
  onUndo: () => void
}

const EXAMPLES = ['Paciente, José Gómez', 'Raza, anglo-árabe', 'Edad, once años']

function fieldLabel(id: FieldId): string {
  return FIELDS.find((field) => field.id === id)?.label ?? id
}

export function FreeDictationSheet({
  open,
  listening,
  interim,
  error,
  activeField,
  captured,
  onClose,
  onToggleMic,
  onUndo,
}: FreeDictationSheetProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const hasCaptured = captured.length > 0

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Dictado por campos"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-grab" />
        <header className="sheet-head">
          <div>
            <span className="sheet-kicker">Dictado libre</span>
            <h2>Dicta cada campo</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar dictado">
            <CloseIcon />
          </button>
        </header>

        <div className="dict-examples" aria-hidden="true">
          {EXAMPLES.map((example) => (
            <span key={example}>«{example}»</span>
          ))}
        </div>

        <div className={`live-box ${listening ? 'is-live' : ''}`} aria-live="polite">
          <span className="live-label">
            {listening
              ? 'Te escucho…'
              : hasCaptured
                ? 'Pulsa el micrófono para continuar'
                : 'Sin dictado todavía'}
          </span>
          <p className={interim ? '' : 'is-empty'}>
            {interim || 'Di el nombre del campo y su valor. Haz una pausa breve entre campos.'}
          </p>
        </div>

        {activeField ? (
          <p className="active-field">
            Campo activo: <strong>{fieldLabel(activeField)}</strong>
            {listening ? ' · habla y se rellena' : ''}
          </p>
        ) : null}

        {error ? <p className="notice notice-error">{error}</p> : null}

        {hasCaptured ? (
          <div className="captured-list" aria-label="Campos dictados">
            {captured.map((chunk) => (
              <div className="captured-chunk" key={chunk.id}>
                {chunk.lines.map((line) => (
                  <div className="captured-row" key={`${chunk.id}-${line.field}`}>
                    <span className="captured-field">{fieldLabel(line.field)}</span>
                    <span className="captured-value">{line.value}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : null}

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
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onUndo}
            disabled={!hasCaptured}
          >
            <UndoIcon size={17} />
            Deshacer
          </button>
          <button type="button" className="btn btn-primary grow" onClick={onClose}>
            Terminar
            <CheckIcon size={17} />
          </button>
        </div>

        <p className="sheet-footnote">
          El micrófono sigue activo hasta que pulses «Terminar». Puedes dictar los campos
          en cualquier orden y corregirlos después escribiendo.
        </p>
      </section>
    </div>
  )
}

import type { FieldDef } from '../schema'
import { MicIcon } from './Icons'

interface FieldInputProps {
  field: FieldDef
  value: string
  dictating: boolean
  listening: boolean
  interim: string
  onChange: (value: string) => void
  onDictate: () => void
}

export function FieldInput({
  field,
  value,
  dictating,
  listening,
  interim,
  onChange,
  onDictate,
}: FieldInputProps) {
  const inputId = `field-${field.id}`
  const showLive = dictating && listening
  const liveText = interim || (showLive ? 'Escuchando…' : '')

  return (
    <div className={`field ${field.wide ? 'field-wide' : ''}`}>
      <div className="field-head">
        <label htmlFor={inputId}>{field.label}</label>
        <button
          type="button"
          className={`dictate-btn ${dictating && listening ? 'is-live' : ''}`}
          onClick={onDictate}
          aria-label={`Dictar ${field.label}`}
        >
          <MicIcon size={15} />
          Dictar
        </button>
      </div>

      {field.kind === 'sex' ? (
        <div className="sex-chips" role="group" aria-label={field.label}>
          {(field.options ?? []).map((option) => (
            <button
              key={option}
              type="button"
              className={`chip ${value === option ? 'is-active' : ''}`}
              onClick={() => onChange(value === option ? '' : option)}
              aria-pressed={value === option}
            >
              {option}
            </button>
          ))}
          {value && !(field.options ?? []).includes(value) ? (
            <button type="button" className="chip is-active" onClick={() => onChange('')}>
              {value}
            </button>
          ) : null}
        </div>
      ) : field.kind === 'textarea' ? (
        <textarea
          id={inputId}
          rows={field.rows ?? 5}
          value={value}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          id={inputId}
          type={field.kind === 'date' ? 'date' : 'text'}
          value={value}
          placeholder={field.placeholder}
          inputMode={field.kind === 'age' ? 'numeric' : 'text'}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
        />
      )}

      {showLive ? (
        <p className="field-live" aria-live="polite">
          <span className="dot" />
          {liveText}
        </p>
      ) : field.hint ? (
        <p className="field-hint">{field.hint}</p>
      ) : null}
    </div>
  )
}

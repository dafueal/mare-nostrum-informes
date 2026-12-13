import { useEffect, useState } from 'react'
import type { Settings } from '../storage'
import { DEFAULT_SETTINGS } from '../storage'
import { CloseIcon } from './Icons'

interface SettingsModalProps {
  open: boolean
  settings: Settings
  speechSupported: boolean
  onClose: () => void
  onSave: (settings: Settings) => void
}

export function SettingsModal({
  open,
  settings,
  speechSupported,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<Settings>(settings)

  useEffect(() => {
    if (open) setDraft(settings)
  }, [open, settings])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setDraft((current) => ({ ...current, [key]: value }))

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Ajustes"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <h2>Ajustes</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar ajustes">
            <CloseIcon />
          </button>
        </header>

        <div className="modal-body">
          <label className="stack">
            <span>Nombre de la clínica</span>
            <input
              type="text"
              value={draft.clinic}
              onChange={(event) => update('clinic', event.target.value)}
              placeholder="NOSTRUM"
            />
          </label>

          <label className="stack">
            <span>Título del informe</span>
            <input
              type="text"
              value={draft.reportTitle}
              onChange={(event) => update('reportTitle', event.target.value)}
              placeholder="Informe de visita ortopédica"
            />
          </label>

          <label className="stack">
            <span>Veterinario por defecto</span>
            <input
              type="text"
              value={draft.defaultVet}
              onChange={(event) => update('defaultVet', event.target.value)}
              placeholder="Salvador"
            />
          </label>

          <label className="switch">
            <input
              type="checkbox"
              checked={draft.autoAdvance}
              onChange={(event) => update('autoAdvance', event.target.checked)}
            />
            <span className="switch-track" aria-hidden="true" />
            <span>Avanzar automáticamente al terminar cada campo</span>
          </label>

          <div className="settings-info">
            <h3>Dictado por voz</h3>
            {speechSupported ? (
              <p>
                El dictado usa el reconocimiento de voz del navegador. En Chrome y Edge el
                audio se procesa en los servidores de Google; en Safari, en los de Apple.
                La conexión debe estar activa.
              </p>
            ) : (
              <p className="warn">
                Este navegador no admite dictado por voz. Usa Chrome, Edge o Safari
                (iOS 14.5 o superior). Puedes rellenar los campos escribiendo.
              </p>
            )}
            <p>
              En el móvil puedes añadir la app a la pantalla de inicio desde el menú del
              navegador para usarla como una aplicación.
            </p>
          </div>

          <p className="muted small">
            Los informes se guardan solo en este dispositivo (almacenamiento local del
            navegador).
          </p>
        </div>

        <footer className="modal-foot">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setDraft(DEFAULT_SETTINGS)}
          >
            Restablecer
          </button>
          <div className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onSave(draft)
              onClose()
            }}
          >
            Guardar ajustes
          </button>
        </footer>
      </div>
    </div>
  )
}

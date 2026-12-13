import { useEffect, useState } from 'react'
import type { Report } from '../schema'
import type { Settings } from '../storage'
import { buildReportText } from '../storage'
import { ReportSheet } from './ReportSheet'
import { CheckIcon, CloseIcon, CopyIcon, PrintIcon, SaveIcon, ShareIcon } from './Icons'

interface PreviewModalProps {
  open: boolean
  report: Report
  settings: Settings
  onClose: () => void
  onSave: () => void
  onNotify: (message: string) => void
}

export function PreviewModal({
  open,
  report,
  settings,
  onClose,
  onSave,
  onNotify,
}: PreviewModalProps) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1800)
    return () => window.clearTimeout(timer)
  }, [copied])

  if (!open) return null

  const text = buildReportText(report, settings)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      onNotify('Informe copiado al portapapeles')
    } catch {
      onNotify('No se pudo copiar el texto')
    }
  }

  const share = async () => {
    if (typeof navigator.share !== 'function') {
      await copy()
      return
    }
    try {
      await navigator.share({ title: settings.reportTitle, text })
    } catch {
      /* el usuario ha cancelado */
    }
  }

  return (
    <div className="modal-backdrop preview-backdrop">
      <div className="preview" role="dialog" aria-modal="true" aria-label="Vista previa del informe">
        <header className="preview-bar">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            <CloseIcon size={18} />
            <span className="hide-sm">Cerrar</span>
          </button>
          <div className="preview-actions">
            <button type="button" className="btn btn-ghost" onClick={copy} title="Copiar texto">
              {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
              <span className="hide-sm">{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
            <button type="button" className="btn btn-ghost" onClick={share} title="Compartir">
              <ShareIcon size={18} />
              <span className="hide-sm">Compartir</span>
            </button>
            <button type="button" className="btn btn-ghost" onClick={onSave} title="Guardar informe">
              <SaveIcon size={18} />
              <span className="hide-sm">Guardar</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.print()}
              title="Imprimir o guardar como PDF"
            >
              <PrintIcon size={18} />
              PDF
            </button>
          </div>
        </header>

        <div className="preview-scroll">
          <ReportSheet report={report} settings={settings} />
        </div>
      </div>
    </div>
  )
}

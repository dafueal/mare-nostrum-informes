import type { Report } from '../schema'
import type { Settings } from '../storage'
import { formatDate } from '../normalize'

interface ReportSheetProps {
  report: Report
  settings: Settings
}

export function ReportSheet({ report, settings }: ReportSheetProps) {
  const items: Array<[string, string]> = [
    ['Fecha', formatDate(report.fecha)],
    ['Veterinario', report.veterinario],
    ['Paciente', report.paciente],
    ['Raza', report.raza],
    ['Sexo', report.sexo],
    ['Edad', report.edad],
  ]

  return (
    <article className="report-sheet" id="report-sheet">
      <header className="report-letterhead">
        <div>
          <div className="report-clinic">{settings.clinic || 'Clínica veterinaria'}</div>
          <div className="report-clinic-sub">Servicio veterinario</div>
        </div>
        <div className="report-stamp">Informe clínico</div>
      </header>

      <h1 className="report-title">{settings.reportTitle}</h1>

      <dl className="report-grid">
        {items.map(([label, value]) => (
          <div className="report-item" key={label}>
            <dt>{label}</dt>
            <dd>{value || '—'}</dd>
          </div>
        ))}
      </dl>

      <section className="report-section">
        <h2>Observaciones</h2>
        <p className={report.observaciones.trim() ? '' : 'is-empty'}>
          {report.observaciones.trim() || 'Sin observaciones.'}
        </p>
      </section>

      <footer className="report-footer">
        <div className="report-signature">
          <span>Fdo.</span>
          <strong>{report.veterinario || '\u00A0'}</strong>
        </div>
        <p className="report-footnote">Documento generado con Clínica Equina Mare Nostrum</p>
      </footer>
    </article>
  )
}

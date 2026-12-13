import { useMemo, useState } from 'react'
import type { Report } from '../schema'
import { formatDate } from '../normalize'
import { CopyIcon, DocIcon, PlusIcon, TrashIcon } from './Icons'

interface ReportsViewProps {
  reports: Report[]
  onNew: () => void
  onOpen: (report: Report) => void
  onPreview: (report: Report) => void
  onDuplicate: (report: Report) => void
  onDelete: (id: string) => void
}

function shortDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function ReportsView({
  reports,
  onNew,
  onOpen,
  onPreview,
  onDuplicate,
  onDelete,
}: ReportsViewProps) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return reports
    return reports.filter((report) =>
      [report.paciente, report.raza, report.veterinario, report.fecha, report.sexo]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    )
  }, [reports, query])

  const remove = (report: Report) => {
    const name = report.paciente || 'este informe'
    if (window.confirm(`¿Eliminar el informe de ${name}? No se puede deshacer.`)) {
      onDelete(report.id)
    }
  }

  return (
    <div className="reports-view">
      <div className="reports-head">
        <div>
          <h1>Informes guardados</h1>
          <p className="muted">
            {reports.length === 0
              ? 'Todavía no hay informes.'
              : `${reports.length} ${reports.length === 1 ? 'informe' : 'informes'} en este dispositivo.`}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onNew}>
          <PlusIcon size={18} />
          Nuevo
        </button>
      </div>

      {reports.length > 3 ? (
        <input
          className="search"
          type="search"
          placeholder="Buscar por paciente, raza, fecha…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      ) : null}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <DocIcon size={30} />
          </div>
          <h2>{reports.length === 0 ? 'Sin informes todavía' : 'Sin resultados'}</h2>
          <p>
            {reports.length === 0
              ? 'Crea un informe, dicta los campos y guárdalo. Quedará disponible aquí.'
              : 'Prueba con otro nombre o fecha.'}
          </p>
          {reports.length === 0 ? (
            <button type="button" className="btn btn-primary" onClick={onNew}>
              <PlusIcon size={18} />
              Crear el primero
            </button>
          ) : null}
        </div>
      ) : (
        <ul className="report-list">
          {filtered.map((report) => (
            <li key={report.id} className="report-card">
              <button type="button" className="report-main" onClick={() => onOpen(report)}>
                <span className="report-card-top">
                  <strong>{report.paciente || 'Sin paciente'}</strong>
                  <span className="report-date">{formatDate(report.fecha) || 'Sin fecha'}</span>
                </span>
                <span className="report-card-sub">
                  {[report.raza, report.sexo, report.edad].filter(Boolean).join(' · ') ||
                    'Sin datos del paciente'}
                </span>
                <span className="report-card-meta">
                  {report.veterinario ? `Vet. ${report.veterinario}` : 'Sin veterinario'} ·
                  actualizado {shortDate(report.updatedAt)}
                </span>
              </button>
              <div className="report-card-actions">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onPreview(report)}
                  aria-label="Ver informe"
                  title="Ver informe"
                >
                  <DocIcon size={18} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onDuplicate(report)}
                  aria-label="Duplicar informe"
                  title="Duplicar"
                >
                  <CopyIcon size={18} />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => remove(report)}
                  aria-label="Eliminar informe"
                  title="Eliminar"
                >
                  <TrashIcon size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

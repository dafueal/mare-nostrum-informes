import { emptyReport, type Report } from './schema'
import { todayISO } from './normalize'

const REPORTS_KEY = 'salvavet.reports.v1'
const DRAFT_KEY = 'salvavet.draft.v1'
const SETTINGS_KEY = 'salvavet.settings.v1'

export interface Settings {
  clinic: string
  defaultVet: string
  reportTitle: string
  autoAdvance: boolean
  dictationMode: DictationMode
}

export type DictationMode = 'named' | 'guided'

export const DEFAULT_SETTINGS: Settings = {
  clinic: 'NOSTRUM',
  defaultVet: 'Salvador',
  reportTitle: 'Informe de visita ortopédica',
  autoAdvance: true,
  dictationMode: 'named',
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function loadSettings(): Settings {
  const stored = safeParse<Partial<Settings>>(localStorage.getItem(SETTINGS_KEY))
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* almacenamiento no disponible */
  }
}

export function loadReports(): Report[] {
  const stored = safeParse<Report[]>(localStorage.getItem(REPORTS_KEY))
  if (!Array.isArray(stored)) return []
  return stored
    .filter((item) => item && typeof item.id === 'string')
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

export function saveReports(reports: Report[]): void {
  try {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports))
  } catch {
    /* almacenamiento no disponible */
  }
}

export function loadDraft(): Report | null {
  const draft = safeParse<Report>(localStorage.getItem(DRAFT_KEY))
  if (!draft || typeof draft.id !== 'string') return null
  return { ...emptyReport(), ...draft }
}

export function saveDraft(report: Report): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(report))
  } catch {
    /* almacenamiento no disponible */
  }
}

export function createReport(settings: Settings): Report {
  return {
    ...emptyReport(),
    fecha: todayISO(),
    veterinario: settings.defaultVet,
  }
}

export function buildReportText(report: Report, settings: Settings): string {
  const date = report.fecha
    ? report.fecha.split('-').reverse().join('/')
    : ''
  const rows = [
    ['Fecha', date],
    ['Veterinario', report.veterinario],
    ['Paciente', report.paciente],
    ['Raza', report.raza],
    ['Sexo', report.sexo],
    ['Edad', report.edad],
  ]
    .filter(([, value]) => value.trim() !== '')
    .map(([label, value]) => `${label}: ${value}`)

  const parts = [
    settings.clinic.toUpperCase(),
    settings.reportTitle.toUpperCase(),
    '',
    ...rows,
  ]
  if (report.observaciones.trim()) {
    parts.push('', 'OBSERVACIONES', report.observaciones.trim())
  }
  if (report.veterinario.trim()) {
    parts.push('', `Fdo. ${report.veterinario.trim()}`)
  }
  return parts.join('\n')
}

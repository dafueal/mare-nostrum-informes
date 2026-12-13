export type FieldId =
  | 'fecha'
  | 'veterinario'
  | 'paciente'
  | 'raza'
  | 'sexo'
  | 'edad'
  | 'observaciones'

export interface Report {
  id: string
  createdAt: number
  updatedAt: number
  fecha: string // ISO yyyy-mm-dd
  veterinario: string
  paciente: string
  raza: string
  sexo: string
  edad: string
  observaciones: string
}

export type FieldKind = 'date' | 'text' | 'sex' | 'age' | 'textarea'

export interface FieldDef {
  id: FieldId
  label: string
  kind: FieldKind
  placeholder?: string
  hint?: string
  options?: string[]
  rows?: number
  wide?: boolean
}

export interface FieldGroup {
  id: string
  title: string
  description?: string
  fields: FieldDef[]
}

export const GROUPS: FieldGroup[] = [
  {
    id: 'meta',
    title: 'Datos del informe',
    fields: [
      {
        id: 'fecha',
        label: 'Fecha',
        kind: 'date',
        hint: 'Di «hoy» o la fecha completa',
      },
      {
        id: 'veterinario',
        label: 'Veterinario',
        kind: 'text',
        placeholder: 'Salvador',
      },
    ],
  },
  {
    id: 'patient',
    title: 'Paciente',
    description: 'Estos son los primeros campos del informe.',
    fields: [
      {
        id: 'paciente',
        label: 'Paciente',
        kind: 'text',
        placeholder: 'Nombre del paciente',
      },
      {
        id: 'raza',
        label: 'Raza',
        kind: 'text',
        placeholder: 'Anglo-árabe',
      },
      {
        id: 'sexo',
        label: 'Sexo',
        kind: 'sex',
        options: ['Hembra', 'Macho', 'Castrado'],
      },
      {
        id: 'edad',
        label: 'Edad',
        kind: 'age',
        placeholder: '11 años',
      },
    ],
  },
  {
    id: 'notes',
    title: 'Observaciones',
    description: 'Se irá ampliando con el resto de apartados del informe.',
    fields: [
      {
        id: 'observaciones',
        label: 'Observaciones',
        kind: 'textarea',
        rows: 6,
        placeholder:
          'Motivo de consulta, exploración, hallazgos, diagnóstico…',
        wide: true,
      },
    ],
  },
]

export const FIELDS: FieldDef[] = GROUPS.flatMap((group) => group.fields)

export const DICTATION_FIELDS: FieldDef[] = FIELDS

export function emptyReport(): Report {
  const now = Date.now()
  return {
    id: createId(),
    createdAt: now,
    updatedAt: now,
    fecha: '',
    veterinario: '',
    paciente: '',
    raza: '',
    sexo: '',
    edad: '',
    observaciones: '',
  }
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function hasContent(report: Report): boolean {
  return FIELDS.some((field) => report[field.id].trim() !== '')
}

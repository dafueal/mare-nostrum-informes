import type { FieldId } from './schema'

/**
 * Interpreta lo dictado para el modo «digo el campo».
 *
 * Acepta frases como «Paciente, José Gómez», «Raza: anglo-árabe» o
 * «Observaciones: cojera leve del miembro posterior derecho», incluso varias
 * en el mismo fragmento.
 */

interface LabelDef {
  field: FieldId
  phrases: string[]
}

const LABEL_DEFS: LabelDef[] = [
  { field: 'fecha', phrases: ['fecha de la visita', 'fecha'] },
  {
    field: 'veterinario',
    phrases: [
      'nombre del veterinario',
      'veterinario responsable',
      'veterinario',
      'veterinaria',
      'doctor',
      'doctora',
    ],
  },
  {
    field: 'paciente',
    phrases: ['nombre del paciente', 'nombre de el paciente', 'paciente', 'nombre'],
  },
  { field: 'raza', phrases: ['raza'] },
  { field: 'sexo', phrases: ['sexo'] },
  { field: 'edad', phrases: ['edad'] },
  {
    field: 'observaciones',
    phrases: ['observaciones', 'observacion', 'notas', 'comentarios', 'comentario'],
  },
]

interface LabelMatcher {
  field: FieldId
  phrase: string
  regex: RegExp
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const SEPARATOR = '[\\s,.;:!?¿¡()\\-–—]+'

const MATCHERS: LabelMatcher[] = LABEL_DEFS.flatMap(({ field, phrases }) =>
  phrases.map((phrase) => ({
    field,
    phrase,
    regex: new RegExp(
      `${phrase.split(' ').map(escapeRegExp).join(SEPARATOR)}(?![\\p{L}\\p{N}])`,
      'gu',
    ),
  })),
).sort((a, b) => b.phrase.length - a.phrase.length)

const WORD_CHAR = /[\p{L}\p{N}]/u

/** Palabras que pueden preceder al nombre de un campo al hablar. */
const MARKERS = new Set([
  'y',
  'e',
  'ahora',
  'siguiente',
  'luego',
  'despues',
  'punto',
  'campo',
  'vale',
  'ok',
  'okey',
  'bueno',
  'el',
  'la',
  'los',
  'las',
])

/** Palabras que por sí solas no aportan valor (se ignoran). */
const FILLERS = new Set([
  ...MARKERS,
  'pues',
  'mmm',
  'eh',
  'em',
  'esto',
  'entonces',
])

function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = ''
  const map: number[] = []
  for (let index = 0; index < text.length; index += 1) {
    const base = text[index]
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
    for (const char of base) {
      folded += char
      map.push(index)
    }
  }
  return { folded, map }
}

function cleanValue(value: string): string {
  let text = value.trim()
  text = text.replace(/^[\s,.;:!?¿¡()\-–—"'«»]+/, '')
  text = text.replace(
    /(?:[\s,.;:!?¿¡()\-–—"'»]+(?:y|e|ahora|siguiente|luego|punto|campo))+$/i,
    '',
  )
  text = text.replace(/[\s,;:]+$/, '')
  return text.replace(/\s+/g, ' ').trim()
}

function isFiller(value: string): boolean {
  const words = value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
  return words.length > 0 && words.every((word) => FILLERS.has(word))
}

function isLabelPosition(folded: string, start: number): boolean {
  if (start === 0) return true
  const before = folded.slice(0, start).replace(/\s+$/, '')
  if (!before) return true
  const lastChar = before[before.length - 1]
  if (/[,.;:!?¿¡()\-–—"'«»]/.test(lastChar)) return true
  const words = before.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const previous = words[words.length - 1] ?? ''
  return MARKERS.has(previous)
}

export interface DictationPiece {
  field: FieldId
  value: string
  /** true = continúa el valor del mismo campo; false = valor nuevo. */
  append: boolean
}

export interface ParsedChunk {
  pieces: DictationPiece[]
  lastField: FieldId | null
}

/**
 * Extrae los campos mencionados en un fragmento de dictado.
 *
 * @param chunk texto reconocido
 * @param activeField campo que se estaba rellenando (para continuaciones)
 */
export function parseDictation(chunk: string, activeField: FieldId | null): ParsedChunk {
  const text = chunk.trim()
  if (!text) return { pieces: [], lastField: activeField }

  const { folded, map } = foldWithMap(text)

  const candidates: Array<{ field: FieldId; start: number; end: number }> = []
  for (const matcher of MATCHERS) {
    matcher.regex.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = matcher.regex.exec(folded)) !== null) {
      const start = match.index
      if (start > 0 && WORD_CHAR.test(folded[start - 1])) {
        // No es una etiqueta si está pegada a otra palabra (p. ej. «extraza»).
        if (match[0].length === 0) matcher.regex.lastIndex += 1
        continue
      }
      candidates.push({
        field: matcher.field,
        start,
        end: start + match[0].length,
      })
      if (match[0].length === 0) matcher.regex.lastIndex += 1
    }
  }

  candidates.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start))

  const accepted: Array<{ field: FieldId; start: number; end: number }> = []
  for (const candidate of candidates) {
    const overlaps = accepted.some(
      (item) => candidate.start < item.end && candidate.end > item.start,
    )
    if (overlaps) continue
    if (!isLabelPosition(folded, candidate.start)) continue
    accepted.push(candidate)
    // Las observaciones ocupan el resto del dictado.
    if (candidate.field === 'observaciones') break
  }

  if (accepted.length === 0) {
    if (!activeField) return { pieces: [], lastField: null }
    const value = cleanValue(text)
    if (!value || isFiller(value)) return { pieces: [], lastField: activeField }
    return {
      pieces: [{ field: activeField, value, append: true }],
      lastField: activeField,
    }
  }

  const pieces: DictationPiece[] = []

  const firstOriginal = map[accepted[0].start] ?? 0
  const leading = cleanValue(text.slice(0, firstOriginal))
  if (activeField && leading && !isFiller(leading)) {
    pieces.push({ field: activeField, value: leading, append: true })
  }

  accepted.forEach((label, index) => {
    const valueStart = map[label.end] ?? text.length
    const valueEnd =
      index + 1 < accepted.length ? (map[accepted[index + 1].start] ?? text.length) : text.length
    const value = cleanValue(text.slice(valueStart, valueEnd))
    if (value) pieces.push({ field: label.field, value, append: false })
  })

  return { pieces, lastField: accepted[accepted.length - 1].field }
}

import type { FieldId } from './schema'

const MONTHS: Record<string, number> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
}

const NUMBER_WORDS: Record<string, number> = {
  cero: 0,
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiuno: 21,
  veintiun: 21,
  veintiuna: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  ciento: 100,
  doscientos: 200,
  trescientos: 300,
  cuatrocientos: 400,
  quinientos: 500,
  seiscientos: 600,
  setecientos: 700,
  ochocientos: 800,
  novecientos: 900,
  mil: 1000,
}

export function deaccent(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function lower(value: string): string {
  return deaccent(value).toLowerCase()
}

function parseWordGroup(words: string[]): number | null {
  let total = 0
  let current = 0
  let seen = false

  for (const word of words) {
    const value = NUMBER_WORDS[word]
    if (value === undefined) continue
    seen = true
    if (value === 1000) {
      total += (current || 1) * 1000
      current = 0
    } else {
      current += value
    }
  }
  return seen ? total + current : null
}

/** Devuelve los grupos numéricos que aparecen en el texto, en orden. */
export function extractNumbers(text: string): number[] {
  const tokens = lower(text)
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)

  const groups: string[][] = []
  let current: string[] = []

  for (const token of tokens) {
    const isNumber =
      /^\d+$/.test(token) || Object.prototype.hasOwnProperty.call(NUMBER_WORDS, token)
    if (isNumber) {
      current.push(token)
    } else if (token === 'y' && current.length > 0) {
      // «treinta y uno»
      continue
    } else if (current.length > 0) {
      groups.push(current)
      current = []
    }
  }
  if (current.length > 0) groups.push(current)

  const numbers: number[] = []
  for (const group of groups) {
    const digits = group.filter((token) => /^\d+$/.test(token))
    const words = group.filter((token) => !/^\d+$/.test(token))

    if (digits.length === 0) {
      const value = parseWordGroup(words)
      if (value !== null) numbers.push(value)
      continue
    }

    // «dos cero dos seis» suele ser un año dictado dígito a dígito.
    if (
      words.length === 0 &&
      digits.length === 4 &&
      digits.every((token) => token.length === 1)
    ) {
      numbers.push(Number.parseInt(digits.join(''), 10))
      continue
    }

    for (const token of digits) {
      numbers.push(Number.parseInt(token, 10))
    }
    if (words.length > 0) {
      const value = parseWordGroup(words)
      if (value !== null) numbers.push(value)
    }
  }

  return numbers
}

function pad(value: number): string {
  return value.toString().padStart(2, '0')
}

function toISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

function validDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12) return null
  if (day < 1 || day > daysInMonth(year, month)) return null
  return `${year}-${pad(month)}-${pad(day)}`
}

function expandYear(value: number): number {
  if (value >= 1000) return value
  if (value >= 100) return 2000 + (value % 100)
  if (value >= 0 && value <= 99) return 2000 + value
  return value
}

/** Convierte lo dictado («29 de octubre de 2026», «29/10/2026»…) a ISO. */
export function normalizeFecha(input: string, now = new Date()): string | null {
  const text = lower(input).trim()
  if (!text) return null

  if (/\bhoy\b/.test(text)) return toISO(now)
  if (/\bayer\b/.test(text)) {
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    return toISO(yesterday)
  }

  const isoMatch = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/)
  if (isoMatch) {
    return validDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]))
  }

  let monthByName: number | undefined
  for (const [name, number] of Object.entries(MONTHS)) {
    if (new RegExp(`\\b${name}\\b`).test(text)) {
      monthByName = number
      break
    }
  }

  const numbers = extractNumbers(text)
  let day: number | undefined
  let month: number | undefined
  let year: number | undefined

  if (monthByName !== undefined) {
    month = monthByName
    day = numbers.find((value) => value >= 1 && value <= 31)
    year = numbers.find((value) => value > 31)
    if (year === undefined && numbers.length >= 2) {
      const last = numbers[numbers.length - 1]
      if (last > 31) year = last
    }
    year = year === undefined ? now.getFullYear() : expandYear(year)
  } else if (numbers.length >= 3) {
    const [a, b, c] = numbers
    if (a >= 1000) {
      year = a
      month = b
      day = c
    } else if (c >= 1000) {
      year = c
      day = a
      month = b
      if (month > 12 && day <= 12) {
        ;[day, month] = [month, day]
      }
    } else {
      year = expandYear(c)
      day = a
      month = b
      if (month > 12 && day <= 12) {
        ;[day, month] = [month, day]
      }
    }
  } else if (numbers.length === 2) {
    day = numbers[0]
    month = numbers[1]
    year = now.getFullYear()
  } else if (numbers.length === 1) {
    const value = numbers[0]
    if (value >= 19000101 && value <= 29991231) {
      const raw = String(value)
      if (raw.length === 8) {
        day = Number(raw.slice(0, 2))
        month = Number(raw.slice(2, 4))
        year = Number(raw.slice(4))
      }
    } else if (value >= 10101 && value <= 991231) {
      const raw = String(value).padStart(6, '0')
      day = Number(raw.slice(0, 2))
      month = Number(raw.slice(2, 4))
      year = expandYear(Number(raw.slice(4)))
    }
  }

  if (day === undefined || month === undefined || year === undefined) return null
  return validDate(year, month, day)
}

function stripLeadEs(value: string): string {
  return value.replace(/^(es|son)\s+/i, '')
}

function tidy(value: string): string {
  let text = value.replace(/\s+/g, ' ').trim()
  text = text.replace(/^[\s,.;:¡!¿?]+/, '').replace(/[\s,;:]+$/, '')
  text = stripLeadEs(text)
  text = text.replace(/\.+$/, '')
  if (!text) return ''
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function normalizeEdad(value: string): string {
  const numbers = extractNumbers(value)
  if (numbers.length > 0) {
    const age = numbers[0]
    if (age >= 0 && age <= 80) {
      return age === 1 ? '1 año' : `${age} años`
    }
  }
  return tidy(value)
}

const BREEDS: Record<string, string> = {
  'anglo arabe': 'Anglo-árabe',
  'angloarabe': 'Anglo-árabe',
  'hispano arabe': 'Hispano-árabe',
  'pura raza espanol': 'Pura Raza Español',
  'pura raza espanola': 'Pura Raza Española',
  'pura raza': 'Pura Raza',
  'cruzado': 'Cruzado',
  'cruzada': 'Cruzada',
  'mestizo': 'Mestizo',
  'mestiza': 'Mestiza',
}

export function normalizeRaza(value: string): string {
  const key = lower(stripLeadEs(value)).replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
  if (BREEDS[key]) return BREEDS[key]
  return tidy(value)
}

export function normalizeSexo(value: string): string {
  const text = lower(value)
  if (/\bcastrad/.test(text)) return 'Castrado'
  if (/\besteriliz/.test(text)) return 'Esterilizada'
  if (/\b(hembra|yegua|femenin|female)\b/.test(text)) return 'Hembra'
  if (/\b(macho|semental|masculin|male)\b/.test(text)) return 'Macho'
  return tidy(value)
}

function tidyParagraph(value: string): string {
  const text = value
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text
}

export interface NormalizeResult {
  value: string
  ok: boolean
  error?: string
}

export function normalizeValue(field: FieldId, raw: string): NormalizeResult {
  switch (field) {
    case 'fecha': {
      const iso = normalizeFecha(raw)
      return iso
        ? { value: iso, ok: true }
        : { value: '', ok: false, error: 'No se ha entendido la fecha. Prueba: «29 de octubre de 2026».' }
    }
    case 'edad':
      return { value: normalizeEdad(raw), ok: true }
    case 'raza':
      return { value: normalizeRaza(raw), ok: true }
    case 'sexo':
      return { value: normalizeSexo(raw), ok: true }
    case 'observaciones':
      return { value: tidyParagraph(raw), ok: true }
    default:
      return { value: tidy(raw), ok: true }
  }
}

export function formatDate(iso: string): string {
  if (!iso) return ''
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return iso
  return `${match[3]}/${match[2]}/${match[1]}`
}

export function todayISO(): string {
  return toISO(new Date())
}

import {
  normalizeEdad,
  normalizeFecha,
  normalizeRaza,
  normalizeSexo,
  normalizeValue,
  formatDate,
} from '../src/normalize.ts'

const fails: string[] = []
function eq(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) fails.push(`${label}: esperado ${JSON.stringify(expected)}, obtenido ${JSON.stringify(actual)}`)
}

const today = new Date()
const pad = (n: number) => String(n).padStart(2, '0')
const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
const year = today.getFullYear()

eq('fecha texto', normalizeFecha('29 de octubre de 2026'), '2026-10-29')
eq('fecha barras', normalizeFecha('29/10/2026'), '2026-10-29')
eq('fecha iso', normalizeFecha('2026-10-29'), '2026-10-29')
eq('fecha hoy', normalizeFecha('hoy'), todayIso)
eq('fecha sin año', normalizeFecha('29 de octubre'), `${year}-10-29`)
eq('fecha palabras', normalizeFecha('treinta y uno de enero de dos mil veintiséis'), '2026-01-31')
eq('fecha numeros', normalizeFecha('3 4 2026'), '2026-04-03')
eq('fecha imposible', normalizeFecha('31 de febrero de 2026'), null)
eq('fecha ddmm', normalizeFecha('11/12/2026'), '2026-12-11')
eq('edad palabras', normalizeEdad('once años'), '11 años')
eq('edad singular', normalizeEdad('un año'), '1 año')
eq('edad número', normalizeEdad('11'), '11 años')
eq('edad 24', normalizeEdad('veinticuatro meses'), '24 años')
eq('sexo hembra', normalizeSexo('hembra'), 'Hembra')
eq('sexo yegua', normalizeSexo('es una yegua'), 'Hembra')
eq('sexo castrado', normalizeSexo('castrado'), 'Castrado')
eq('raza anglo', normalizeRaza('anglo árabe'), 'Anglo-árabe')
eq('raza anglo con guion', normalizeRaza('anglo-arabe'), 'Anglo-árabe')
eq('raza con es', normalizeRaza('es anglo árabe'), 'Anglo-árabe')
eq('raza pre', normalizeRaza('pura raza español'), 'Pura Raza Español')
eq('formatDate', formatDate('2026-10-29'), '29/10/2026')
const obs = normalizeValue('observaciones', '  cojera   leve del miembro posterior  ')
eq('observaciones', obs.value, 'Cojera leve del miembro posterior')
const bad = normalizeValue('fecha', 'no me acuerdo')
eq('fecha no entendida', bad.ok, false)

console.log(fails.length ? `FALLOS (${fails.length})\n${fails.join('\n')}` : 'TODO OK')
process.exit(fails.length ? 1 : 0)

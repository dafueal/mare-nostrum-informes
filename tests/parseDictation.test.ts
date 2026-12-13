import { parseDictation } from '../src/parseDictation.ts'
import type { FieldId } from '../src/schema.ts'

const fails: string[] = []

function eq(label: string, actual: unknown, expected: unknown) {
  if (actual !== expected) {
    fails.push(`${label}: esperado ${JSON.stringify(expected)}, obtenido ${JSON.stringify(actual)}`)
  }
}

function only(chunk: string, active: FieldId | null = null) {
  const parsed = parseDictation(chunk, active)
  return { parsed, piece: parsed.pieces[0] }
}

{
  const { parsed, piece } = only('Paciente José Gómez')
  eq('paciente campo', piece?.field, 'paciente')
  eq('paciente valor', piece?.value, 'José Gómez')
  eq('paciente nuevo', piece?.append, false)
  eq('paciente último campo', parsed.lastField, 'paciente')
}

{
  const { piece } = only('Raza anglo árabe')
  eq('raza valor', piece?.value, 'anglo árabe')
}

{
  const { piece } = only('Sexo: hembra')
  eq('sexo valor', piece?.value, 'hembra')
}

{
  const { piece } = only('Edad once años')
  eq('edad valor', piece?.value, 'once años')
}

{
  const { piece } = only('Veterinario, Salvador')
  eq('veterinario valor', piece?.value, 'Salvador')
}

{
  const { piece } = only('Fecha 29 de octubre de 2026')
  eq('fecha valor', piece?.value, '29 de octubre de 2026')
}

{
  const { piece } = only('Fecha de hoy')
  eq('fecha de hoy campo', piece?.field, 'fecha')
  eq('fecha de hoy valor', piece?.value, 'de hoy')
}

{
  const { piece } = only('Nombre del veterinario Salvador')
  eq('nombre del veterinario', piece?.field, 'veterinario')
  eq('nombre del veterinario valor', piece?.value, 'Salvador')
}

{
  const { piece } = only('Observaciones cojera leve del miembro posterior derecho')
  eq('observaciones valor', piece?.value, 'cojera leve del miembro posterior derecho')
}

{
  const { piece } = only('El veterinario Salvador')
  eq('veterinario con artículo', piece?.field, 'veterinario')
  eq('veterinario con artículo valor', piece?.value, 'Salvador')
}

{
  const { piece } = only('La raza es anglo árabe')
  eq('raza con es', piece?.field, 'raza')
  eq('raza con es valor', piece?.value, 'es anglo árabe')
}

{
  const { parsed } = only('Paciente José Gómez y Raza anglo-árabe')
  eq('dos campos', parsed.pieces.length, 2)
  eq('dos campos paciente', parsed.pieces[0]?.value, 'José Gómez')
  eq('dos campos raza', parsed.pieces[1]?.field, 'raza')
  eq('dos campos raza valor', parsed.pieces[1]?.value, 'anglo-árabe')
}

{
  const { parsed } = only('Sexo hembra y Edad once años')
  eq('sexo y edad', parsed.pieces.length, 2)
  eq('sexo y edad sexo', parsed.pieces[0]?.value, 'hembra')
  eq('sexo y edad edad', parsed.pieces[1]?.value, 'once años')
}

{
  const { parsed } = only('Vale, paciente José Gómez')
  eq('filler ignorado', parsed.pieces.length, 1)
  eq('filler valor', parsed.pieces[0]?.value, 'José Gómez')
}

{
  const { piece } = only('nombre del paciente José Gómez')
  eq('nombre del paciente', piece?.field, 'paciente')
  eq('nombre del paciente valor', piece?.value, 'José Gómez')
}

{
  const { piece } = only('Pérez', 'paciente')
  eq('continuación campo', piece?.field, 'paciente')
  eq('continuación valor', piece?.value, 'Pérez')
  eq('continuación append', piece?.append, true)
}

{
  const { parsed } = only('pura raza', 'raza')
  eq('pura raza no es etiqueta', parsed.pieces.length, 1)
  eq('pura raza continúa', parsed.pieces[0]?.append, true)
}

{
  const { parsed } = only('y raza anglo árabe', 'paciente')
  eq('marcador y', parsed.pieces.length, 1)
  eq('marcador y campo', parsed.pieces[0]?.field, 'raza')
}

{
  const { parsed } = only('Observaciones el paciente presenta cojera de la raza anglo')
  eq('observaciones no se divide', parsed.pieces.length, 1)
  eq(
    'observaciones texto completo',
    parsed.pieces[0]?.value,
    'el paciente presenta cojera de la raza anglo',
  )
}

{
  const { parsed } = only('peso quinientos kilos')
  eq('sin etiqueta', parsed.pieces.length, 0)
  eq('sin etiqueta último', parsed.lastField, null)
}

{
  const { parsed } = only('extraza anglo árabe')
  eq('etiqueta dentro de palabra', parsed.pieces.length, 0)
}

{
  const { parsed } = only('razonable')
  eq('etiqueta con sufijo', parsed.pieces.length, 0)
}

{
  const { parsed } = only('Edad')
  eq('etiqueta sin valor', parsed.pieces.length, 0)
  eq('etiqueta sin valor campo', parsed.lastField, 'edad')
}

{
  const { parsed } = only('Paciente, José Gómez. Raza, Anglo-árabe.')
  eq('con puntuación', parsed.pieces.length, 2)
  eq('con puntuación paciente', parsed.pieces[0]?.value, 'José Gómez.')
  eq('con puntuación raza', parsed.pieces[1]?.value, 'Anglo-árabe.')
}

console.log(fails.length ? `FALLOS (${fails.length})\n${fails.join('\n')}` : 'PARSE OK')
process.exit(fails.length ? 1 : 0)

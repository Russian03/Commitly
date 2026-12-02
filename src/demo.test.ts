import { describe, expect, it } from 'vitest'
import { demoData, demoRepository } from './demo'
import { experience } from './domain/experience'
import { catchUp } from './domain/catchUp'
import { levelProgress } from './domain/points'
import { reconcile } from './domain/history'
import { decodeDocument, encodeDocument } from './data/document'

const TODAY = '2026-12-02'
const YESTERDAY = '2026-12-01'

describe('datos de prueba', () => {
  it('son válidos para la app', () => {
    const data = demoData(TODAY)

    expect(decodeDocument(encodeDocument(data))).toEqual({ status: 'ok', data })
    expect(reconcile(data, TODAY)).toBe(data)
  })

  it('es el caso: diez días perfectos hace dos días, ayer sin entrar y hoy la primera vez', () => {
    const data = demoData(TODAY)
    const found = catchUp(data, data.levelSeen, YESTERDAY)

    // Lo ganado: un día de metas y los logros de las ocho metas y de días perfectos.
    expect(found?.segments.map(({ kind }) => kind)).toEqual([
      'days',
      ...Array<string>(8).fill('goal'),
      'perfect',
    ])
    expect(found?.segments[0]).toMatchObject({ days: 1, points: 120 })
    const level = (points: number) => levelProgress(points).level
    expect(level(found?.before ?? 0)).toBe(5)
    expect(level(experience(data, YESTERDAY))).toBe(7)
    expect(data.days[YESTERDAY]).toMatchObject({ done: [] })
  })

  it('el repositorio siempre devuelve los datos de partida y no guarda', async () => {
    const repository = demoRepository(() => TODAY)

    expect(await repository.load()).toEqual({ status: 'ready', data: demoData(TODAY) })
    await expect(repository.save(demoData(TODAY))).resolves.toBeUndefined()
    expect(await repository.startOver()).toEqual(demoData(TODAY))
    expect(await repository.erase()).toEqual(demoData(TODAY))
  })
})

import { describe, expect, it } from 'vitest'
import { addGoal, logAmount, removeGoal, toggleGoal, updateGoal } from './actions'
import type { AppData } from './appData'
import { createEmptyData } from './appData'
import type { Tracking } from './goal'
import { MAX_GOALS_PER_DAY, PRESET_TRACKING } from './goal'
import { reconcile } from './history'
import { custom, preset, record, unwrap } from './testing'

const FRIDAY = '2026-11-27'
const SATURDAY = '2026-11-28'

const withRead = (): AppData => unwrap(addGoal(createEmptyData(), FRIDAY, preset('read')))

describe('addGoal', () => {
  it('añade la meta arriba y la programa hoy', () => {
    const data = unwrap(addGoal(withRead(), FRIDAY, preset('water')))

    expect(data.goals.map((goal) => goal.id)).toEqual(['g2', 'g1'])
    expect(data.days[FRIDAY]).toEqual({ scheduled: ['g1', 'g2'], done: [] })
    expect(data.nextGoalNumber).toBe(3)
  })

  it('no la programa hoy si hoy no toca', () => {
    const data = unwrap(addGoal(createEmptyData(), FRIDAY, preset('read', [1])))

    expect(data.days[FRIDAY]?.scheduled).toEqual([])
  })

  it('guarda el título limpio y los días ordenados', () => {
    const data = unwrap(addGoal(createEmptyData(), FRIDAY, custom('  Pintar  ', [5, 1, 5])))

    expect(data.goals[0]).toEqual({
      id: 'g1',
      content: { kind: 'custom', title: 'Pintar' },
      tracking: { mode: 'check' },
      weekdays: [1, 5],
      removedOn: null,
    })
  })

  it('conserva la imagen elegida para una meta propia', () => {
    const data = unwrap(addGoal(createEmptyData(), FRIDAY, custom('Pintar', [1], 'art')))

    expect(data.goals[0]?.content).toEqual({ kind: 'custom', title: 'Pintar', image: 'art' })
  })

  it('no anota la imagen de siempre', () => {
    const data = unwrap(addGoal(createEmptyData(), FRIDAY, custom('Pintar', [1], 'custom')))

    expect(data.goals[0]?.content).toStrictEqual({ kind: 'custom', title: 'Pintar' })
  })

  it('no deja repetir un nombre aunque cambie la imagen', () => {
    const data = unwrap(addGoal(createEmptyData(), FRIDAY, custom('Pintar', [1], 'art')))

    expect(addGoal(data, FRIDAY, custom('pintar', [1], 'pet'))).toEqual({
      ok: false,
      error: 'duplicate',
    })
  })

  it('no repinta los días anteriores', () => {
    const before = withRead()
    const data = unwrap(addGoal(before, SATURDAY, preset('water')))

    expect(data.days[FRIDAY]).toEqual({ scheduled: ['g1'], done: [] })
    expect(data.days[SATURDAY]?.scheduled).toEqual(['g1', 'g2'])
  })

  it('rellena los días pendientes con las metas de antes del cambio', () => {
    const data = unwrap(addGoal(withRead(), '2026-11-30', preset('water')))

    expect(data.days['2026-11-29']?.scheduled).toEqual(['g1'])
    expect(data.days['2026-11-30']?.scheduled).toEqual(['g1', 'g2'])
  })

  it('con el reloj atrasado también la añade a los días ya creados por delante', () => {
    const ahead = reconcile(withRead(), SATURDAY)

    const data = unwrap(addGoal(ahead, FRIDAY, preset('water')))

    expect(data.days[SATURDAY]?.scheduled).toEqual(['g1', 'g2'])
  })

  it.each([
    ['un título vacío', custom('   '), 'title-empty'],
    ['un título demasiado largo', custom('a'.repeat(41)), 'title-too-long'],
    ['ningún día', preset('water', []), 'no-weekdays'],
    ['un ejemplo repetido', preset('read'), 'duplicate'],
  ])('rechaza %s', (_, draft, error) => {
    expect(addGoal(withRead(), FRIDAY, draft)).toEqual({ ok: false, error })
  })

  it('rechaza un título propio repetido aunque cambien las mayúsculas', () => {
    const data = unwrap(addGoal(createEmptyData(), FRIDAY, custom('Pintar')))

    expect(addGoal(data, FRIDAY, custom('PINTAR'))).toEqual({ ok: false, error: 'duplicate' })
  })

  it(`admite como máximo ${MAX_GOALS_PER_DAY} metas en un mismo día`, () => {
    let data = createEmptyData()
    for (let index = 0; index < MAX_GOALS_PER_DAY; index += 1) {
      data = unwrap(addGoal(data, FRIDAY, custom(`Meta ${index}`, [5])))
    }

    expect(addGoal(data, FRIDAY, custom('Otra', [1, 5]))).toEqual({ ok: false, error: 'day-full' })
    expect(addGoal(data, FRIDAY, custom('Otra', [1])).ok).toBe(true)
  })
})

describe('toggleGoal', () => {
  it('marca y desmarca la meta de hoy', () => {
    const done = unwrap(toggleGoal(withRead(), FRIDAY, 'g1'))
    expect(done.days[FRIDAY]?.done).toEqual(['g1'])

    const undone = unwrap(toggleGoal(done, FRIDAY, 'g1'))
    expect(undone.days[FRIDAY]?.done).toEqual([])
  })

  it('pasada la medianoche marca en el día nuevo y deja el anterior igual', () => {
    const data = unwrap(toggleGoal(withRead(), SATURDAY, 'g1'))

    expect(data.days[FRIDAY]?.done).toEqual([])
    expect(data.days[SATURDAY]?.done).toEqual(['g1'])
  })

  it('rechaza una meta que hoy no toca', () => {
    const data = unwrap(addGoal(createEmptyData(), FRIDAY, preset('read', [1])))

    expect(toggleGoal(data, FRIDAY, 'g1')).toEqual({ ok: false, error: 'not-scheduled' })
  })

  it('rechaza una meta que no existe', () => {
    expect(toggleGoal(withRead(), FRIDAY, 'g9')).toEqual({ ok: false, error: 'not-found' })
  })
})

describe('removeGoal', () => {
  const twoDays = (): AppData => {
    const friday = unwrap(toggleGoal(withRead(), FRIDAY, 'g1'))
    return unwrap(toggleGoal(friday, SATURDAY, 'g1'))
  }

  it('la retira de hoy, aunque estuviera marcada, y conserva el pasado', () => {
    const data = unwrap(removeGoal(twoDays(), SATURDAY, 'g1'))

    expect(data.days[SATURDAY]).toEqual({ scheduled: [], done: [] })
    expect(data.days[FRIDAY]).toEqual(record(['g1'], ['g1']))
  })

  it('la archiva para no perder a qué se refería el historial', () => {
    const data = unwrap(removeGoal(twoDays(), SATURDAY, 'g1'))

    expect(data.goals).toEqual([expect.objectContaining({ id: 'g1', removedOn: SATURDAY })])
  })

  it('permite volver a añadirla como una meta nueva y sin marcar', () => {
    const removed = unwrap(removeGoal(twoDays(), SATURDAY, 'g1'))

    const data = unwrap(addGoal(removed, SATURDAY, preset('read')))

    expect(data.days[SATURDAY]).toEqual({ scheduled: ['g2'], done: [] })
  })

  it('rechaza quitar dos veces la misma meta', () => {
    const data = unwrap(removeGoal(withRead(), FRIDAY, 'g1'))

    expect(removeGoal(data, FRIDAY, 'g1')).toEqual({ ok: false, error: 'not-found' })
  })
})

describe('updateGoal', () => {
  it('cambia el título sin tocar lo marcado', () => {
    const added = unwrap(addGoal(createEmptyData(), FRIDAY, custom('Pintar')))
    const marked = unwrap(toggleGoal(added, FRIDAY, 'g1'))

    const data = unwrap(updateGoal(marked, FRIDAY, 'g1', custom('Dibujar')))

    expect(data.goals[0]?.content).toEqual({ kind: 'custom', title: 'Dibujar' })
    expect(data.days[FRIDAY]).toEqual(record(['g1'], ['g1']))
  })

  it('no toca las demás metas', () => {
    const two = unwrap(addGoal(withRead(), FRIDAY, preset('water')))

    const data = unwrap(updateGoal(two, FRIDAY, 'g2', preset('water', [1])))

    expect(data.goals.find((goal) => goal.id === 'g1')).toBe(
      two.goals.find((goal) => goal.id === 'g1'),
    )
    expect(data.days[FRIDAY]?.scheduled).toEqual(['g1'])
  })

  it('al quitar el día de hoy la retira de hoy y conserva el pasado', () => {
    const marked = unwrap(toggleGoal(withRead(), FRIDAY, 'g1'))
    const saturday = reconcile(marked, SATURDAY)

    const data = unwrap(updateGoal(saturday, SATURDAY, 'g1', preset('read', [1])))

    expect(data.days[SATURDAY]?.scheduled).toEqual([])
    expect(data.days[FRIDAY]).toEqual(record(['g1'], ['g1']))
  })

  it('al añadir el día de hoy la programa hoy', () => {
    const monday = unwrap(addGoal(createEmptyData(), FRIDAY, preset('read', [1])))

    const data = unwrap(updateGoal(monday, FRIDAY, 'g1', preset('read', [1, 5])))

    expect(data.days[FRIDAY]?.scheduled).toEqual(['g1'])
  })

  it('no se considera duplicada de sí misma', () => {
    expect(updateGoal(withRead(), FRIDAY, 'g1', preset('read', [5])).ok).toBe(true)
  })

  it('rechaza convertirla en otra que ya existe', () => {
    const data = unwrap(addGoal(withRead(), FRIDAY, preset('water')))

    expect(updateGoal(data, FRIDAY, 'g2', preset('read'))).toEqual({
      ok: false,
      error: 'duplicate',
    })
  })

  it('rechaza moverla a un día lleno', () => {
    let data = unwrap(addGoal(createEmptyData(), FRIDAY, preset('read', [1])))
    for (let index = 0; index < MAX_GOALS_PER_DAY; index += 1) {
      data = unwrap(addGoal(data, FRIDAY, custom(`Meta ${index}`, [5])))
    }

    expect(updateGoal(data, FRIDAY, 'g1', preset('read', [5]))).toEqual({
      ok: false,
      error: 'day-full',
    })
  })

  it('valida los datos nuevos', () => {
    expect(updateGoal(withRead(), FRIDAY, 'g1', preset('read', []))).toEqual({
      ok: false,
      error: 'no-weekdays',
    })
  })

  it('rechaza una meta que no existe', () => {
    expect(updateGoal(withRead(), FRIDAY, 'g9', preset('read'))).toEqual({
      ok: false,
      error: 'not-found',
    })
  })
})

describe('metas con cantidad', () => {
  const WATER: Tracking = { mode: 'dial', unit: 'ml', target: 2000, step: 50 }
  const withWater = (tracking: Tracking = WATER): AppData =>
    unwrap(addGoal(createEmptyData(), FRIDAY, { ...custom('Agua'), tracking }))

  it('las de ejemplo se crean con su forma de anotarse', () => {
    const data = unwrap(
      addGoal(createEmptyData(), FRIDAY, { ...preset('run'), tracking: undefined }),
    )

    expect(data.goals[0]?.tracking).toEqual(PRESET_TRACKING.run)
  })

  it('suma lo anotado y la cumple al llegar al objetivo', () => {
    const half = unwrap(logAmount(withWater(), FRIDAY, 'g1', { kind: 'add', value: 1250 }))
    expect(half.days[FRIDAY]).toEqual({
      scheduled: ['g1'],
      done: [],
      amounts: { g1: { value: 1250, target: 2000 } },
    })

    const full = unwrap(logAmount(half, FRIDAY, 'g1', { kind: 'add', value: 750 }))
    expect(full.days[FRIDAY]?.done).toEqual(['g1'])
    expect(full.days[FRIDAY]?.amounts?.g1?.value).toBe(2000)
  })

  it('deja de estar cumplida si se baja del objetivo', () => {
    const full = unwrap(logAmount(withWater(), FRIDAY, 'g1', { kind: 'set', value: 2500 }))
    const less = unwrap(logAmount(full, FRIDAY, 'g1', { kind: 'add', value: -600 }))

    expect(less.days[FRIDAY]?.done).toEqual([])
    expect(less.days[FRIDAY]?.amounts?.g1?.value).toBe(1400)
  })

  it('no baja de cero y borra el registro al vaciarla', () => {
    const some = unwrap(logAmount(withWater(), FRIDAY, 'g1', { kind: 'add', value: 300 }))
    const none = unwrap(logAmount(some, FRIDAY, 'g1', { kind: 'add', value: -900 }))

    expect(none.days[FRIDAY]).toEqual({ scheduled: ['g1'], done: [] })
  })

  it('no hace trampas con decimales', () => {
    const run: Tracking = { mode: 'count', unit: 'km', target: 5, step: 0.5 }
    let data = withWater(run)
    data = unwrap(logAmount(data, FRIDAY, 'g1', { kind: 'add', value: 0.1 }))
    data = unwrap(logAmount(data, FRIDAY, 'g1', { kind: 'add', value: 0.2 }))

    expect(data.days[FRIDAY]?.amounts?.g1?.value).toBe(0.3)
  })

  it('el objetivo de ese día no cambia si luego se edita la meta, salvo hoy', () => {
    const logged = unwrap(logAmount(withWater(), FRIDAY, 'g1', { kind: 'add', value: 1500 }))
    const edited = unwrap(
      updateGoal(logged, FRIDAY, 'g1', {
        ...custom('Agua'),
        tracking: { ...WATER, target: 1500 },
      }),
    )

    expect(edited.days[FRIDAY]?.done).toEqual(['g1'])
    expect(edited.days[FRIDAY]?.amounts?.g1?.target).toBe(1500)
  })

  it('el día siguiente empieza sin lo anotado y deja el anterior igual', () => {
    const logged = unwrap(logAmount(withWater(), FRIDAY, 'g1', { kind: 'add', value: 500 }))
    const next = unwrap(logAmount(logged, SATURDAY, 'g1', { kind: 'add', value: 250 }))

    expect(next.days[FRIDAY]?.amounts?.g1?.value).toBe(500)
    expect(next.days[SATURDAY]?.amounts?.g1?.value).toBe(250)
  })

  it('quitar la meta borra lo anotado de hoy', () => {
    const logged = unwrap(logAmount(withWater(), FRIDAY, 'g1', { kind: 'add', value: 500 }))
    const removed = unwrap(removeGoal(logged, FRIDAY, 'g1'))

    expect(removed.days[FRIDAY]?.amounts).toBeUndefined()
  })

  it('rechaza lo que no encaja', () => {
    const data = withWater()

    expect(logAmount(data, FRIDAY, 'g9', { kind: 'add', value: 1 })).toEqual({
      ok: false,
      error: 'not-found',
    })
    expect(logAmount(withRead(), FRIDAY, 'g1', { kind: 'add', value: 1 })).toEqual({
      ok: false,
      error: 'wrong-mode',
    })
    expect(logAmount(data, FRIDAY, 'g1', { kind: 'add', value: Number.NaN })).toEqual({
      ok: false,
      error: 'wrong-mode',
    })
    expect(toggleGoal(data, FRIDAY, 'g1')).toEqual({ ok: false, error: 'wrong-mode' })
  })

  it('rechaza objetivos y saltos que no valen', () => {
    for (const bad of [
      { ...WATER, target: 0 },
      { ...WATER, target: 1e9 },
      { ...WATER, target: Number.NaN },
    ] as const) {
      expect(addGoal(createEmptyData(), FRIDAY, { ...custom('Agua'), tracking: bad })).toEqual({
        ok: false,
        error: 'bad-tracking',
      })
    }
  })

  it('el salto sale del objetivo y no de lo que se mande', () => {
    const data = unwrap(
      addGoal(createEmptyData(), FRIDAY, { ...custom('Agua'), tracking: { ...WATER, step: 7 } }),
    )

    expect(data.goals[0]?.tracking).toMatchObject({ step: 50 })
  })

  describe('un tope (tiempo en redes)', () => {
    const withSocial = () =>
      unwrap(addGoal(createEmptyData(), FRIDAY, { ...preset('social'), tracking: undefined }))

    it('es un tope de 1 h 30', () => {
      expect(withSocial().goals[0]?.tracking).toMatchObject({ limit: true, target: 90 })
    })

    it('empieza cumplido el día que se crea', () => {
      expect(withSocial().days[FRIDAY]?.done).toEqual(['g1'])
    })

    it('sigue cumplido al sumar tiempo sin pasarse, también justo en el tope', () => {
      const used = unwrap(logAmount(withSocial(), FRIDAY, 'g1', { kind: 'add', value: 90 }))

      expect(used.days[FRIDAY]?.amounts?.g1?.value).toBe(90)
      expect(used.days[FRIDAY]?.done).toEqual(['g1'])
    })

    it('deja de estar cumplido al pasarse y se anota lo gastado de verdad', () => {
      const over = unwrap(logAmount(withSocial(), FRIDAY, 'g1', { kind: 'set', value: 120 }))

      expect(over.days[FRIDAY]?.amounts?.g1?.value).toBe(120)
      expect(over.days[FRIDAY]?.done).toEqual([])
    })

    it('vuelve a cumplirse al quitar tiempo hasta quedar dentro del tope', () => {
      const over = unwrap(logAmount(withSocial(), FRIDAY, 'g1', { kind: 'set', value: 120 }))
      const back = unwrap(logAmount(over, FRIDAY, 'g1', { kind: 'add', value: -30 }))

      expect(back.days[FRIDAY]?.done).toEqual(['g1'])
    })

    it('no admite más de un día entero de redes', () => {
      const day = unwrap(logAmount(withSocial(), FRIDAY, 'g1', { kind: 'set', value: 99_999 }))

      expect(day.days[FRIDAY]?.amounts?.g1?.value).toBe(1440)
    })

    it('un día nuevo empieza cumplido sin haber anotado nada', () => {
      const next = reconcile(withSocial(), '2026-11-28')

      expect(next.days['2026-11-28']?.done).toEqual(['g1'])
    })

    it('al editar el objetivo no recorta lo ya gastado', () => {
      const over = unwrap(logAmount(withSocial(), FRIDAY, 'g1', { kind: 'set', value: 120 }))
      const edited = unwrap(
        updateGoal(over, FRIDAY, 'g1', {
          ...preset('social'),
          tracking: { mode: 'count', unit: 'min', target: 60, step: 5, limit: true },
        }),
      )

      expect(edited.days[FRIDAY]?.amounts?.g1?.value).toBe(120)
      expect(edited.days[FRIDAY]?.done).toEqual([])
    })
  })

  it('no anota más de lo que se había propuesto', () => {
    const data = unwrap(logAmount(withWater(), FRIDAY, 'g1', { kind: 'set', value: 9999 }))

    expect(data.days[FRIDAY]?.amounts?.g1?.value).toBe(2000)
  })

  it('el tope de las redes no se puede subir de 1 h 30', () => {
    const social = { ...preset('social'), tracking: { ...PRESET_TRACKING.social, target: 120 } }

    expect(addGoal(createEmptyData(), FRIDAY, social)).toEqual({
      ok: false,
      error: 'bad-tracking',
    })
  })

  it('no deja pasar de marcar a contar al editar', () => {
    expect(
      updateGoal(withWater(), FRIDAY, 'g1', { ...custom('Agua'), tracking: { mode: 'check' } }),
    ).toEqual({
      ok: false,
      error: 'bad-tracking',
    })
  })

  it('puede cambiar de km a millas sin tocar lo anotado', () => {
    const run: Tracking = { mode: 'count', unit: 'km', target: 5, step: 0.5 }
    const logged = unwrap(logAmount(withWater(run), FRIDAY, 'g1', { kind: 'add', value: 3 }))
    const miles = unwrap(
      updateGoal(logged, FRIDAY, 'g1', { ...custom('Agua'), tracking: { ...run, unit: 'mi' } }),
    )

    expect(miles.goals[0]?.tracking).toMatchObject({ unit: 'mi', target: 5 })
    expect(miles.days[FRIDAY]?.amounts?.g1?.value).toBe(3)
  })
})

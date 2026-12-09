import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../test/render'

vi.mock('../../platform/lifecycle', async () => (await import('../../test/platform')).lifecycleMock)

const title = () => screen.getByRole('heading', { level: 1 })
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const click = (name: string | RegExp) => userEvent.click(button(name))
/** Una tarjeta se llama por su título seguido del dato: «Seguir la dieta Cada día». */
const card = (title: string) => button(new RegExp(`^${title} `))
const clickCard = (title: string) => userEvent.click(card(title))

async function addPreset(name: string) {
  await click('Añadir nueva meta')
  await clickCard(name)
  await click('Añadir')
}

const section = (name: string) => {
  const heading = screen.getByRole('heading', { level: 2, name })
  const element = heading.closest('section')
  if (!element) throw new Error(`Falta la sección ${name}`)
  return within(element)
}

const cardNames = (name: string) =>
  section(name)
    .getAllByRole('listitem')
    .map((item) => item.querySelector('[data-title]')?.textContent)

describe('inicio', () => {
  it('sin metas solo ofrece la tarjeta para añadir', async () => {
    await renderApp()

    expect(cardNames('Hoy')).toEqual(['Añadir nueva meta'])
    expect(screen.queryByText('Hoy no toca ninguna meta.')).not.toBeInTheDocument()
  })

  it('la tarjeta para añadir va siempre al final y abre el catálogo', async () => {
    await renderApp()
    await addPreset('Seguir la dieta')
    await addPreset('Escribir el diario')

    expect(cardNames('Hoy')).toEqual(['Escribir el diario', 'Seguir la dieta', 'Añadir nueva meta'])
    await click('Añadir nueva meta')

    expect(title()).toHaveTextContent('Añadir meta')
  })

  it('no hay botones de añadir ni de editar fuera de las tarjetas', async () => {
    await renderApp()
    await addPreset('Seguir la dieta')

    const main = within(screen.getByRole('main'))

    expect(main.getAllByRole('button')).toHaveLength(2)
  })

  it('solo muestra las metas de hoy', async () => {
    await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Estudiar')
    await click('Viernes')
    await click('Añadir')

    expect(screen.queryByText('Estudiar')).not.toBeInTheDocument()
    expect(screen.getByText('Hoy no toca ninguna meta.')).toBeInTheDocument()
    expect(cardNames('Hoy')).toEqual(['Añadir nueva meta'])
  })
})

describe('catálogo', () => {
  it('ofrece las metas de ejemplo y una propia', async () => {
    await renderApp()
    await click('Añadir nueva meta')

    for (const name of [
      'Seguir la dieta',
      'Estudiar',
      'Hacer ejercicio',
      'Beber agua',
      'Escribir el diario',
      'Dormir antes de las 23:00',
      'Salir a correr',
      'Salir en bici',
      'Comer fruta',
      'Seguir la dieta',
      'Escribir el diario',
      'Levantarse pronto',
      'No fumar',
      'Hacer skincare',
      'Tareas de casa',
      'Orden digital',
      'Tiempo en redes',
      'Crear la mía',
    ]) {
      expect(card(name)).toBeEnabled()
    }
    expect(title()).toHaveFocus()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('no deja repetir una meta ya añadida', async () => {
    await renderApp()
    await addPreset('Seguir la dieta')

    await click('Añadir nueva meta')

    expect(card('Seguir la dieta')).toBeDisabled()
    expect(card('Seguir la dieta')).toHaveAccessibleName('Seguir la dieta Ya añadida')
  })

  /** Los títulos de las tarjetas, en el orden en que se ven. */
  const offered = () =>
    screen.getAllByRole('listitem').map((item) => item.querySelector('[data-title]')?.textContent)

  it('deja al final las ya añadidas y la propia entre unas y otras', async () => {
    await renderApp()
    await addPreset('Leer')
    await addPreset('Meditar')

    await click('Añadir nueva meta')

    expect(offered()).toEqual([
      'Estudiar',
      'Hacer ejercicio',
      'Salir a correr',
      'Salir en bici',
      'Beber agua',
      'Comer fruta',
      'Seguir la dieta',
      'Escribir el diario',
      'Dormir antes de las 23:00',
      'Levantarse pronto',
      'No fumar',
      'Hacer skincare',
      'Tareas de casa',
      'Orden digital',
      'Tiempo en redes',
      'Crear la mía',
      'Leer',
      'Meditar',
    ])
  })

  it('se cierra sin añadir nada', async () => {
    const { store } = await renderApp()
    await click('Añadir nueva meta')

    await click('Cerrar')

    expect(title()).toHaveAccessibleName('Tu día perfecto!')
    expect(store.getState().data.goals).toEqual([])
  })
})

describe('añadir', () => {
  it('propone todos los días y deja la meta arriba de la lista de hoy', async () => {
    await renderApp()
    await addPreset('Seguir la dieta')
    await click('Añadir nueva meta')
    await clickCard('Beber agua')

    for (const day of screen.getAllByRole('button', { name: /^(Lunes|Domingo)$/ })) {
      expect(day).toHaveAttribute('aria-pressed', 'true')
    }
    await click('Añadir')

    expect(cardNames('Hoy')).toEqual(['Beber agua', 'Seguir la dieta', 'Añadir nueva meta'])
    expect(card('Beber agua')).toHaveAccessibleName('Beber agua 0 ml de 2 L')
  })

  it('pide al menos un día', async () => {
    const { store } = await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Escribir el diario')
    for (const day of ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']) {
      await click(day)
    }

    await click('Añadir')

    expect(screen.getByRole('alert')).toHaveTextContent('Elige al menos un día.')
    expect(store.getState().data.goals).toEqual([])
    await click('Lunes')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('meta propia', () => {
  const openForm = async () => {
    await click('Añadir nueva meta')
    await clickCard('Crear la mía')
  }

  it('se crea escribiendo su nombre', async () => {
    await renderApp()
    await openForm()

    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), '  Tocar la guitarra ')
    await click('Añadir')

    expect(cardNames('Hoy')).toEqual(['Tocar la guitarra', 'Añadir nueva meta'])
  })

  it('también se envía con la tecla Intro', async () => {
    await renderApp()
    await openForm()

    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Pintar{Enter}')

    expect(cardNames('Hoy')).toEqual(['Pintar', 'Añadir nueva meta'])
  })

  it.each([
    ['', 'Escribe un nombre.'],
    ['a'.repeat(41), 'Máximo 40 caracteres.'],
  ])('explica por qué no admite «%s»', async (name, message) => {
    await renderApp()
    await openForm()
    const field = screen.getByRole('textbox', { name: 'Nombre' })
    if (name) await userEvent.type(field, name)

    await click('Añadir')

    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(field).toHaveAttribute('aria-invalid', 'true')
    await userEvent.type(field, 'b')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('avisa si ya existe', async () => {
    await renderApp()
    await openForm()
    await userEvent.type(screen.getByRole('textbox'), 'Pintar{Enter}')
    await openForm()

    await userEvent.type(screen.getByRole('textbox'), 'pintar{Enter}')

    expect(screen.getByRole('alert')).toHaveTextContent('Ya tienes esa meta.')
  })
})

describe('marcar', () => {
  it('marca y desmarca la meta de hoy', async () => {
    const { store } = await renderApp()
    await addPreset('Seguir la dieta')

    await clickCard('Seguir la dieta')
    expect(card('Seguir la dieta')).toHaveAttribute('aria-pressed', 'true')
    expect(card('Seguir la dieta')).toHaveAccessibleName('Seguir la dieta Hecho')
    expect(store.getState().data.days['2026-11-27']?.done).toEqual(['g1'])

    await clickCard('Seguir la dieta')
    expect(card('Seguir la dieta')).toHaveAttribute('aria-pressed', 'false')
  })

  it('celebra con chispas al marcar, pero no al añadir', async () => {
    const draw = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    await renderApp()
    await addPreset('Seguir la dieta')

    await click('Añadir nueva meta')
    expect(draw).not.toHaveBeenCalled()
    await click('Cerrar')

    await clickCard('Seguir la dieta')
    expect(draw).toHaveBeenCalledOnce()
    draw.mockRestore()
  })

  it('lo marcado se conserva al volver a abrir la app', async () => {
    const first = await renderApp()
    await addPreset('Seguir la dieta')
    await clickCard('Seguir la dieta')
    first.unmount()

    await renderApp({ storage: first.storage })

    expect(card('Seguir la dieta')).toHaveAttribute('aria-pressed', 'true')
  })

  it('al cambiar de día la lista empieza sin marcar', async () => {
    const clock = { now: new Date(2026, 10, 27, 23, 59) }
    const { store } = await renderApp({ now: () => clock.now })
    await addPreset('Seguir la dieta')
    await clickCard('Seguir la dieta')

    clock.now = new Date(2026, 10, 28, 8, 1)
    act(() => {
      store.getState().refreshDay()
    })

    expect(card('Seguir la dieta')).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('imagen de una meta propia', () => {
  const picture = (name: string) => screen.getByRole('radio', { name })
  const content = (store: Awaited<ReturnType<typeof renderApp>>['store']) =>
    store.getState().data.goals[0]?.content

  it('empieza con la estrella y guarda la elegida', async () => {
    const { store } = await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Crear la mía')
    expect(picture('Estrella')).toBeChecked()

    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Pasear')
    await userEvent.click(picture('Mascota'))
    await click('Añadir')

    expect(content(store)).toEqual({ kind: 'custom', title: 'Pasear', image: 'pet' })
  })

  it('deja usar el dibujo de una meta de ejemplo', async () => {
    const { store } = await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Crear la mía')

    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Caminar')
    await userEvent.click(picture('Salir a correr'))
    await click('Añadir')

    expect(content(store)).toEqual({ kind: 'custom', title: 'Caminar', image: 'run' })
  })

  it('al editar muestra la que tiene y permite cambiarla', async () => {
    const { store } = await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Crear la mía')
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Pasear')
    await userEvent.click(picture('Mascota'))
    await click('Añadir')
    await click('Editar')
    await clickCard('Pasear')
    expect(picture('Mascota')).toBeChecked()

    await userEvent.click(picture('Estrella'))
    await click('Guardar')

    expect(content(store)).toStrictEqual({ kind: 'custom', title: 'Pasear' })
  })

  it('las metas de ejemplo no dejan elegir', async () => {
    await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Escribir el diario')

    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
  })
})

describe('metas con cantidad', () => {
  const dialog = () => within(screen.getByRole('dialog'))
  const logged = (store: Awaited<ReturnType<typeof renderApp>>['store']) =>
    store.getState().data.days['2026-11-27']
  const closed = () =>
    waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

  const press = (name: string) => userEvent.click(dialog().getByRole('button', { name }))

  it('un contador añade o quita lo preparado con + y −', async () => {
    const { store } = await renderApp()
    await addPreset('Leer')
    await clickCard('Leer')
    expect(dialog().getByRole('button', { name: 'Añadir' })).toBeDisabled()
    await press('Más')
    await press('Más')
    await press('Más')
    await press('Menos')
    await press('Añadir')

    await closed()
    expect(logged(store)?.amounts?.g1?.value).toBe(2)

    await clickCard('Leer')
    await press('Más')
    await press('Quitar')
    await closed()
    expect(logged(store)?.amounts?.g1?.value).toBe(1)
  })

  it('lo que se pasa por arriba o por abajo se queda en el objetivo o en cero', async () => {
    const { store } = await renderApp()
    await addPreset('Beber agua')
    const give = async (action: 'Añadir' | 'Quitar', keys: string) => {
      await clickCard('Beber agua')
      dialog().getByRole('slider', { name: 'Cantidad a anotar' }).focus()
      await userEvent.keyboard(keys)
      await press(action)
      await closed()
    }

    await give('Añadir', '{ArrowRight>21/}')
    expect(card('Beber agua')).toHaveAccessibleName('Beber agua 1 L 50 ml de 2 L')

    await give('Añadir', '{End}')
    expect(logged(store)?.amounts?.g1?.value).toBe(2000)
    expect(logged(store)?.done).toEqual(['g1'])

    await give('Quitar', '{End}')
    expect(logged(store)?.amounts).toBeUndefined()
    expect(logged(store)?.done).toEqual([])
  })

  it('la cruz cierra sin anotar nada', async () => {
    const { store } = await renderApp()
    await addPreset('Leer')
    await clickCard('Leer')
    await press('Más')
    await press('Cancelar')

    await closed()
    expect(logged(store)?.amounts).toBeUndefined()
  })

  it('Escape cierra la ventana sin cambiar nada', async () => {
    const { store } = await renderApp()
    await addPreset('Leer')
    await clickCard('Leer')
    await userEvent.click(dialog().getByRole('button', { name: 'Más' }))

    await userEvent.keyboard('{Escape}')

    await closed()
    expect(logged(store)?.amounts).toBeUndefined()
  })

  it('correr se puede anotar en km o en millas, con el salto ya calculado', async () => {
    const { store } = await renderApp()
    await addPreset('Salir a correr')
    await clickCard('Salir a correr')

    dialog().getByRole('slider').focus()
    await userEvent.keyboard('{ArrowRight}')
    await press('Añadir')
    await closed()
    await clickCard('Salir a correr')
    expect(dialog().getByRole('status')).toHaveTextContent('100 m de 5 km')
    await userEvent.click(dialog().getByRole('button', { name: 'millas' }))

    expect(store.getState().data.goals[0]?.tracking).toMatchObject({ unit: 'mi' })
    expect(dialog().getByRole('status')).toHaveTextContent('0,06 de 3,11 millas')
  })

  it('de correr no se elige el salto, solo la distancia', async () => {
    await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Salir a correr')

    expect(screen.getByRole('textbox', { name: 'Objetivo (km)' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /salto/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Contador' })).not.toBeInTheDocument()
  })

  it('estudiar y meditar dejan poner el límite que se quiera', async () => {
    const { store } = await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Estudiar')
    const target = screen.getByRole('textbox', { name: 'Objetivo (min)' })
    await userEvent.clear(target)
    await userEvent.type(target, '150')
    await click('Añadir')

    expect(store.getState().data.goals[0]?.tracking).toMatchObject({ target: 150, mode: 'dial' })
    expect(card('Estudiar')).toHaveAccessibleName('Estudiar 0 min de 2 h 30 min')
  })

  it('el tiempo en redes se elige entre opciones y de 5 en 5, sin pasar de 1 h 30', async () => {
    const { store } = await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Tiempo en redes')

    expect(button('Subir 5')).toBeDisabled()
    await click('30 min')
    await click('Subir 5')
    await click('Subir 5')
    await click('Bajar 5')
    await click('Añadir')

    expect(store.getState().data.goals[0]?.tracking).toMatchObject({ target: 35, limit: true })
    expect(card('Tiempo en redes')).toHaveAccessibleName('Tiempo en redes 0 min · máx. 35 min')

    await clickCard('Tiempo en redes')
    // En un tope el dial deja pasarse (hasta un día entero): pasarse es incumplir.
    expect(dialog().getByRole('slider')).toHaveAttribute('aria-valuemax', '1440')
    await press('Añadir')
    await closed()
    expect(logged(store)?.done).toEqual(['g1'])
  })

  it('una meta propia en minutos va con dial', async () => {
    const { store } = await renderApp()
    await click('Añadir nueva meta')
    await clickCard('Crear la mía')
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Nadar')
    await click('Cantidad')
    await click('min')
    const target = screen.getByRole('textbox', { name: 'Objetivo (min)' })
    await userEvent.clear(target)
    await userEvent.type(target, '45')
    await click('Añadir')

    expect(store.getState().data.goals[0]?.tracking).toEqual({
      mode: 'dial',
      unit: 'min',
      target: 45,
      step: 1,
    })
    expect(card('Nadar')).toHaveAccessibleName('Nadar 0 min de 45 min')
  })

  it.each([
    ['Leer', 'páginas'],
    ['Hacer ejercicio', 'min'],
    ['Beber agua', 'ml'],
  ])('en %s se pone el número que se quiera', async (name, unit) => {
    const { store } = await renderApp()
    await click('Añadir nueva meta')
    await clickCard(name)
    const target = screen.getByRole('textbox', { name: `Objetivo (${unit})` })
    await userEvent.clear(target)
    await userEvent.type(target, '75')
    await click('Añadir')

    expect(store.getState().data.goals[0]?.tracking).toMatchObject({ target: 75 })
  })
})

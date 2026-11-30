import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import pkg from '../../../package.json' with { type: 'json' }
import { encodeDocument } from '../../data/document'
import { DATA_KEY } from '../../data/repository'
import { SETTINGS_KEY } from '../../data/settings'
import { memoryStorage, SAMPLE } from '../../data/testing'
import { preset } from '../../domain/testing'
import { system } from '../../test/platform'
import { renderApp } from '../../test/render'

vi.mock('../../platform/lifecycle', async () => (await import('../../test/platform')).lifecycleMock)

afterEach(() => {
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.motion
})

type Options = Parameters<typeof renderApp>[0]

const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const goTo = (name: string) =>
  userEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name }))
const title = () => screen.getByRole('heading', { level: 1 })
const radio = (name: string) => screen.getByRole('radio', { name })
const motionSwitch = () => screen.getByRole('switch', { name: 'Reducir animaciones' })
const buttonsNear = (text: string) =>
  within(screen.getByRole('group', { name: text }))
    .getAllByRole('button')
    .map((button) => button.textContent)

async function openSettings(options: Options = {}) {
  const app = await renderApp(options)
  await goTo(options.language === 'en' ? 'Settings' : 'Ajustes')
  return app
}

/** Espera a que se resuelvan las escrituras pendientes. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)))

describe('ajustes', () => {
  it('agrupa idioma, animaciones, datos y acerca de, con la versión', async () => {
    await openSettings()

    expect(title()).toHaveTextContent('Ajustes')
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Idioma', 'Animaciones', 'Datos', 'Acerca de'])
    expect(screen.getByText(`Versión ${pkg.version}`)).toBeInTheDocument()
  })

  it('enlaza el código fuera de la app', async () => {
    await openSettings()

    const link = screen.getByRole('link', { name: /Código en GitHub/ })

    expect(link).toHaveAttribute('href', 'https://github.com/Russian03/Commitly')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })
})

describe('idioma', () => {
  it('de entrada sigue al móvil', async () => {
    await openSettings()

    expect(radio('Automático')).toBeChecked()
    expect(radio('Español')).not.toBeChecked()
  })

  it('al elegir otro cambia toda la app y se guarda', async () => {
    const { storage } = await openSettings()

    await userEvent.click(radio('English'))

    expect(title()).toHaveTextContent('Settings')
    expect(screen.getByRole('button', { current: 'page' })).toHaveAccessibleName('Settings')
    expect(document.documentElement.lang).toBe('en')
    expect(storage.entries.get(SETTINGS_KEY)).toContain('"en"')

    await userEvent.click(radio('Automatic'))
    expect(title()).toHaveTextContent('Ajustes')
  })

  it('se conserva al volver a abrir la app', async () => {
    const storage = memoryStorage({ [SETTINGS_KEY]: '{"language":"en"}' })

    await renderApp({ language: 'es', storage })

    expect(title()).toHaveAccessibleName('Your perfect day!')
  })

  it('escribe cada idioma en su propio idioma', async () => {
    await openSettings({ language: 'en' })

    expect(screen.getByText('Español')).toHaveAttribute('lang', 'es')
    expect(screen.getByText('English')).toHaveAttribute('lang', 'en')
  })
})

describe('animaciones', () => {
  it('se pueden reducir desde la app', async () => {
    const { storage } = await openSettings()
    expect(motionSwitch()).toHaveAttribute('aria-checked', 'false')

    await userEvent.click(motionSwitch())

    expect(motionSwitch()).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.dataset.motion).toBe('reduce')
    expect(storage.entries.get(SETTINGS_KEY)).toContain('"reduceMotion":true')

    await userEvent.click(motionSwitch())
    expect(document.documentElement.dataset.motion).toBeUndefined()
  })

  it('con ellas reducidas no hay celebración', async () => {
    const app = await openSettings()
    await userEvent.click(motionSwitch())
    act(() => {
      const { addGoal, toggle } = app.store.getState()
      addGoal(preset('read'))
      for (const goal of app.store.getState().data.goals) toggle(goal.id)
    })

    await goTo('Hoy')

    expect(screen.getByRole('heading', { name: 'Día perfecto' })).toBeInTheDocument()
    expect(screen.queryByTestId('celebration')).not.toBeInTheDocument()
  })

  it('avisa si el móvil ya pide reducirlas', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduce'),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }))
    await openSettings()

    expect(motionSwitch()).toHaveAccessibleDescription('El móvil ya pide reducirlas.')
  })

  it('si no, explica qué hace', async () => {
    await openSettings()

    expect(motionSwitch()).toHaveAccessibleDescription('Quita los efectos y las transiciones.')
  })

  it('avisa si el ajuste no se guarda', async () => {
    const memory = memoryStorage()
    await openSettings({
      storage: {
        ...memory,
        set: (key, value) =>
          key === SETTINGS_KEY ? Promise.reject(new Error('lleno')) : memory.set(key, value),
      },
    })

    await userEvent.click(motionSwitch())
    await settle()

    expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido guardar el ajuste.')
  })
})

describe('borrar datos', () => {
  const FIRST = '¿Borrar todas tus metas y tu historial?'
  const SECOND = 'No se puede deshacer. ¿Borrarlo todo?'
  const withData = () =>
    memoryStorage({
      [DATA_KEY]: encodeDocument(SAMPLE),
      [`${DATA_KEY}.corrupt.1`]: 'roto',
      [SETTINGS_KEY]: '{"language":"es"}',
    })

  it('pide confirmarlo dos veces, con los botones cambiados de sitio', async () => {
    const app = await openSettings({ storage: withData() })

    await click('Borrar datos')
    expect(screen.getByText(FIRST)).toHaveFocus()
    expect(buttonsNear(FIRST)).toEqual(['Cancelar', 'Continuar'])

    await click('Continuar')
    expect(screen.getByText(SECOND)).toHaveFocus()
    // Dos toques seguidos en el mismo sitio no llegan a borrar.
    expect(buttonsNear(SECOND)).toEqual(['Borrar todo', 'Cancelar'])
    expect(app.store.getState().data.goals).not.toEqual([])

    await click('Borrar todo')
    await settle()

    expect(screen.getByRole('status')).toHaveTextContent('Datos borrados.')
    expect(app.store.getState().data.goals).toEqual([])
    expect([...app.storage.entries.keys()].sort()).toEqual([DATA_KEY, SETTINGS_KEY])
    expect(title()).toHaveTextContent('Ajustes')
  })

  it.each([
    ['en el primer paso', []],
    ['en el segundo', ['Continuar']],
  ])('se puede cancelar %s', async (_, steps) => {
    const app = await openSettings({ storage: withData() })
    await click('Borrar datos')
    for (const step of steps) await click(step)

    await click('Cancelar')

    expect(screen.getByRole('button', { name: 'Borrar datos' })).toHaveFocus()
    expect(app.store.getState().data.goals).not.toEqual([])
  })

  it('si no se puede borrar lo dice y no pierde nada', async () => {
    const memory = withData()
    let fail = false
    const app = await openSettings({
      storage: {
        ...memory,
        remove: (key) => (fail ? Promise.reject(new Error('ocupado')) : memory.remove(key)),
      },
    })
    fail = true

    await click('Borrar datos')
    await click('Continuar')
    await click('Borrar todo')
    await settle()

    expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido borrar.')
    expect(app.store.getState().data.goals).not.toEqual([])
  })
})

describe('privacidad', () => {
  it('se abre en una página y se vuelve con la flecha', async () => {
    await openSettings()

    await click(/^Privacidad/)

    expect(title()).toHaveTextContent('Privacidad')
    expect(title()).toHaveFocus()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.getByText(/ni siquiera acceso a Internet/)).toBeInTheDocument()

    await click('Volver')

    expect(title()).toHaveTextContent('Ajustes')
  })

  it('el botón atrás de Android la cierra', async () => {
    await openSettings()
    await click(/^Privacidad/)

    act(() => {
      system.pressBack()
    })

    expect(title()).toHaveTextContent('Ajustes')
  })
})

describe('licencias', () => {
  it('lista el software de terceros y enseña cada licencia al tocarla', async () => {
    await openSettings()
    await click(/^Licencias/)
    expect(title()).toHaveTextContent('Licencias')
    const entry = () => screen.getByRole('button', { name: /^React Bits / })
    expect(screen.queryByText(/Commons Clause Restriction/)).not.toBeInTheDocument()

    await userEvent.click(entry())

    expect(entry()).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/Commons Clause Restriction/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^react-dom \d/ })).toBeInTheDocument()
  })
})

describe('en inglés', () => {
  it('traduce las tres pantallas', async () => {
    await openSettings({ language: 'en' })
    expect(title()).toHaveTextContent('Settings')

    await click(/^Privacy/)
    expect(screen.getByText(/not even Internet access/)).toBeInTheDocument()
    await click('Back')
    await click(/^Licenses/)

    expect(title()).toHaveTextContent('Licenses')
  })
})

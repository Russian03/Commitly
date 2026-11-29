import { afterEach, describe, expect, it, vi } from 'vitest'
import en from './en.json'
import es from './es.json'
import { createI18n, followLanguage } from './i18n'

function keysOf(tree: object, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]: [string, unknown]) =>
    typeof value === 'object' && value !== null
      ? keysOf(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  )
}

function valuesOf(tree: object): unknown[] {
  return Object.values(tree).flatMap((value: unknown) =>
    typeof value === 'object' && value !== null ? valuesOf(value) : [value],
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('traducciones', () => {
  it('los dos idiomas tienen exactamente los mismos textos', () => {
    expect(keysOf(en).sort()).toEqual(keysOf(es).sort())
  })

  it.each([
    ['es', es],
    ['en', en],
  ])('no hay textos vacíos en %s', (_, translations) => {
    for (const value of valuesOf(translations)) expect(value).toMatch(/\S/)
  })
})

describe('createI18n', () => {
  it('traduce al momento, sin esperas', () => {
    expect(createI18n('es').t('nav.tasks')).toBe('Tareas')
    expect(createI18n('en').t('nav.tasks')).toBe('Tasks')
  })
})

describe('followLanguage', () => {
  const changeDevice = (tag: string) => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue([tag])
    window.dispatchEvent(new Event('languagechange'))
  }

  it('con «automático» marca el documento y sigue los cambios del móvil', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['es-ES'])
    const i18n = createI18n('en')

    const stop = followLanguage(i18n, 'system')

    await expect.poll(() => document.documentElement.lang).toBe('es')
    changeDevice('en-US')
    await expect.poll(() => document.documentElement.lang).toBe('en')
    expect(i18n.t('nav.year')).toBe('Year')
    stop()
  })

  it('un idioma elegido manda sobre el del móvil', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['es-ES'])
    const i18n = createI18n('es')

    const stop = followLanguage(i18n, 'en')

    await expect.poll(() => document.documentElement.lang).toBe('en')
    changeDevice('es-ES')
    await Promise.resolve()
    expect(i18n.language).toBe('en')
    stop()
  })

  it('deja de seguirlo al detenerlo', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['es-ES'])
    const i18n = createI18n('es')
    followLanguage(i18n, 'system')()

    changeDevice('en-US')
    await Promise.resolve()

    expect(i18n.language).toBe('es')
  })
})

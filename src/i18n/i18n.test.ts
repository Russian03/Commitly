import { describe, expect, it } from 'vitest'
import en from './en.json'
import es from './es.json'
import { createI18n } from './i18n'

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

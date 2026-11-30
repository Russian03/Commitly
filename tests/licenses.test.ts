// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import pkg from '../package.json' with { type: 'json' }
import { collectLicenses } from '../scripts/licenses.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const licenses = collectLicenses(root)
const find = (name: string) => licenses.find((entry) => entry.name === name)

describe('licencias de terceros', () => {
  it('incluye cada dependencia de la app', () => {
    const names = licenses.map((entry) => entry.name)

    for (const name of Object.keys(pkg.dependencies)) {
      expect(names).toContain(name === '@fontsource-variable/inter-tight' ? 'Inter Tight' : name)
    }
  })

  it('incluye también lo que arrastran', () => {
    for (const name of ['scheduler', 'framer-motion', 'motion-dom', 'motion-utils', 'tslib']) {
      expect(find(name)).toBeDefined()
    }
  })

  it('no incluye las herramientas de desarrollo', () => {
    for (const name of ['vite', 'typescript', 'vitest', '@capacitor/cli']) {
      expect(find(name)).toBeUndefined()
    }
  })

  it('cada una trae su texto, y ninguna se repite', () => {
    for (const entry of licenses) {
      expect(entry.license).toMatch(/\S/)
      expect(entry.text.length).toBeGreaterThan(200)
    }
    expect(new Set(licenses.map((entry) => entry.name)).size).toBe(licenses.length)
  })

  it('van ordenadas por nombre', () => {
    const names = licenses.map((entry) => entry.name)

    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')))
  })

  it('React Bits lleva su licencia entera', () => {
    expect(find('React Bits')).toMatchObject({
      license: 'MIT + Commons Clause',
      version: null,
      text: readFileSync(`${root}/docs/licencias/ReactBits-LICENSE.md`, 'utf8').trim(),
    })
  })

  it('las bibliotecas de Android llevan la licencia Apache y el aviso de Cordova', () => {
    const android = find('AndroidX · Kotlin · Apache Cordova')

    expect(android?.license).toBe('Apache-2.0')
    expect(android?.text).toContain('TERMS AND CONDITIONS')
    expect(android?.text).toContain('The Apache Software Foundation')
  })
})

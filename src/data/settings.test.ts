import { describe, expect, it } from 'vitest'
import { createSettingsRepository, DEFAULT_SETTINGS, SETTINGS_KEY } from './settings'
import { memoryStorage } from './testing'

const load = (raw?: string) =>
  createSettingsRepository(memoryStorage(raw === undefined ? {} : { [SETTINGS_KEY]: raw })).load()

describe('ajustes guardados', () => {
  it('sin nada guardado es el español', async () => {
    expect(await load()).toEqual({ language: 'es', notifications: null })
    expect(DEFAULT_SETTINGS).toEqual({ language: 'es', notifications: null })
  })

  it('devuelve lo guardado', async () => {
    const storage = memoryStorage()
    await createSettingsRepository(storage).save({ language: 'en', notifications: null })

    expect(await createSettingsRepository(storage).load()).toEqual({
      language: 'en',
      notifications: null,
    })
  })

  it.each(['roto', '[]', '"es"', 'null'])('ignora un documento sin sentido: %s', async (raw) => {
    expect(await load(raw)).toEqual(DEFAULT_SETTINGS)
  })

  // «system» y «reduceMotion» los guardaban versiones anteriores.
  it('conserva lo que sí entiende y olvida lo que ya no existe', async () => {
    expect(await load('{"language":"system","reduceMotion":true}')).toEqual({
      language: 'es',
      notifications: null,
    })
    expect(await load('{"language":"en","reduceMotion":true,"nuevo":1}')).toEqual({
      language: 'en',
      notifications: null,
    })
  })

  it('guarda de uno en uno y queda el último', async () => {
    const memory = memoryStorage()
    let release: () => void = () => undefined
    let calls = 0
    const repository = createSettingsRepository({
      ...memory,
      set: (key, value) => {
        calls += 1
        if (calls > 1) return memory.set(key, value)
        return new Promise<void>((resolve) => {
          release = () => {
            void memory.set(key, value).then(resolve)
          }
        })
      },
    })

    const first = repository.save({ language: 'es', notifications: null })
    const second = repository.save({ language: 'en', notifications: null })
    await Promise.resolve()
    release()
    await Promise.all([first, second])

    expect(memory.entries.get(SETTINGS_KEY)).toContain('"en"')
  })

  it('un fallo al guardar no impide el siguiente', async () => {
    const memory = memoryStorage()
    let fail = true
    const repository = createSettingsRepository({
      ...memory,
      set: (key, value) =>
        fail ? Promise.reject(new Error('disco lleno')) : memory.set(key, value),
    })

    await expect(repository.save(DEFAULT_SETTINGS)).rejects.toThrow('disco lleno')
    fail = false

    await expect(repository.save(DEFAULT_SETTINGS)).resolves.toBeUndefined()
  })
})

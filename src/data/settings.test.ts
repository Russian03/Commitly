import { describe, expect, it } from 'vitest'
import { createSettingsRepository, DEFAULT_SETTINGS, SETTINGS_KEY } from './settings'
import { memoryStorage } from './testing'

const load = (raw?: string) =>
  createSettingsRepository(memoryStorage(raw === undefined ? {} : { [SETTINGS_KEY]: raw })).load()

describe('ajustes guardados', () => {
  it('sin nada guardado sigue al móvil', async () => {
    expect(await load()).toEqual({ language: 'system', reduceMotion: false })
    expect(DEFAULT_SETTINGS).toEqual({ language: 'system', reduceMotion: false })
  })

  it('devuelve lo guardado', async () => {
    const storage = memoryStorage()
    await createSettingsRepository(storage).save({ language: 'en', reduceMotion: true })

    expect(await createSettingsRepository(storage).load()).toEqual({
      language: 'en',
      reduceMotion: true,
    })
  })

  it.each(['roto', '[]', '"es"', 'null'])('ignora un documento sin sentido: %s', async (raw) => {
    expect(await load(raw)).toEqual(DEFAULT_SETTINGS)
  })

  it('conserva lo que sí entiende', async () => {
    expect(await load('{"language":"fr","reduceMotion":true,"nuevo":1}')).toEqual({
      language: 'system',
      reduceMotion: true,
    })
    expect(await load('{"language":"es","reduceMotion":"sí"}')).toEqual({
      language: 'es',
      reduceMotion: false,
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

    const first = repository.save({ language: 'es', reduceMotion: false })
    const second = repository.save({ language: 'en', reduceMotion: false })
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

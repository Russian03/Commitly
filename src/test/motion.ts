import { vi } from 'vitest'

/** Imita un móvil que pide reducir las animaciones. Se deshace con `vi.unstubAllGlobals()`. */
export function askForReducedMotion(): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }))
}

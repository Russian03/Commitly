/**
 * La pantalla de carga que viene escrita en index.html (ver scripts/splash.ts). Cubre la app hasta
 * que su animación termina y hay algo que enseñar. Sin ese elemento, todo esto no hace nada.
 */

const FADE_MS = 250

const element = () => document.getElementById('splash')

export const splashExists = () => element() !== null

/** La pone en marcha; si ya se había retirado, vuelve a empezar desde el principio. */
export function playSplash(): void {
  let splash = element()
  if (!splash) return
  if (splash.hidden) {
    // Una copia nueva repite las animaciones.
    const copy = splash.cloneNode(true) as HTMLElement
    splash.replaceWith(copy)
    splash = copy
    splash.hidden = false
  }
  splash.setAttribute('data-run', '')
}

/** Se cumple cuando la animación ha terminado, o enseguida si no hay ninguna. */
export async function splashFinished(): Promise<void> {
  const splash = element()
  // Algunas WebView antiguas y el entorno de pruebas no saben enumerar animaciones.
  if (!splash || !('getAnimations' in splash)) return
  const once = splash
    .getAnimations({ subtree: true })
    .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
  // Una animación cancelada (al reducir las animaciones) también cuenta como terminada.
  await Promise.allSettled(once.map((animation) => animation.finished))
}

/** La desvanece y la retira. */
export function hideSplash(reduced: boolean): void {
  const splash = element()
  if (!splash || splash.hidden) return
  if (reduced || !('animate' in splash)) {
    splash.hidden = true
    return
  }
  // Mientras se va, ya se puede tocar lo que hay debajo.
  splash.style.pointerEvents = 'none'
  const fade = splash.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: FADE_MS,
    easing: 'ease-out',
  })
  const remove = () => {
    splash.hidden = true
    splash.style.pointerEvents = ''
  }
  fade.finished.then(remove, remove)
}

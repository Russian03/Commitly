import { useEffect, useState } from 'react'
import { hideSplash, playSplash, splashExists, splashFinished } from '../platform/splash'

/**
 * Mantiene la pantalla de carga mientras `loading` y, después, hasta que acaba su animación.
 * Devuelve si todavía tapa la app.
 */
export function useSplash(loading: boolean, reduced: boolean): boolean {
  const [covering, setCovering] = useState(splashExists)
  // Si hay que volver a cargar, vuelve a taparla.
  if (loading && !covering && splashExists()) setCovering(true)

  useEffect(() => {
    if (!covering) return
    playSplash()
    if (loading) return
    let current = true
    void splashFinished().then(() => {
      if (!current) return
      setCovering(false)
      hideSplash(reduced)
    })
    return () => {
      current = false
    }
  }, [covering, loading, reduced])

  return covering
}

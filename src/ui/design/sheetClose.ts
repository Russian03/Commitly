import { createContext, useContext } from 'react'

export const CloseContext = createContext<() => void>(() => undefined)

/** Cierra la hoja en la que se está, con su animación de bajada. */
export function useSheetClose(): () => void {
  return useContext(CloseContext)
}

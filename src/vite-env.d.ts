/** Versión de `package.json`, inyectada al compilar. */
declare const __APP_VERSION__: string

/** Las licencias de terceros, reunidas al compilar por `scripts/licenses.ts`. */
declare module 'virtual:licenses' {
  export const LICENSES: readonly {
    readonly name: string
    readonly version: string | null
    readonly license: string
    readonly text: string
  }[]
}

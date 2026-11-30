/** Reúne las licencias del software de terceros que viaja dentro de la app. */
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'

export interface License {
  readonly name: string
  /** `null` en lo que no se instala como paquete. */
  readonly version: string | null
  readonly license: string
  readonly text: string
}

interface Manifest {
  readonly name: string
  readonly version: string
  readonly license?: string
  readonly dependencies?: Record<string, string>
}

const LICENSE_FILE = /^(licen[cs]e|copying)(\.\w+)?$/i

/** Nombres más reconocibles que el del paquete. */
const NAMES: Partial<Record<string, string>> = {
  '@fontsource-variable/inter-tight': 'Inter Tight',
}

/** Lo que compila Gradle además de los paquetes; todo con licencia Apache 2.0. */
const ANDROID_NOTICE = `AndroidX — The Android Open Source Project
Kotlin, kotlinx.coroutines, JetBrains Annotations — JetBrains s.r.o.
Guava ListenableFuture — The Guava Authors
JSpecify — The JSpecify Authors
Apache Cordova — Copyright 2012 The Apache Software Foundation

This product includes software developed at
The Apache Software Foundation (http://www.apache.org/).`

const read = (path: string) => readFileSync(path, 'utf8').trim()

const manifestOf = (dir: string) => JSON.parse(read(join(dir, 'package.json'))) as Manifest

/** La carpeta de una dependencia, buscada como lo hace Node. */
function locate(name: string, from: string): string {
  for (let dir = from; ; dir = dirname(dir)) {
    const candidate = join(dir, 'node_modules', name)
    if (existsSync(join(candidate, 'package.json'))) return realpathSync(candidate)
    if (dir === dirname(dir)) throw new Error(`No se encuentra el paquete ${name}`)
  }
}

function licenseOf(dir: string, { name, version, license }: Manifest): License {
  const file = readdirSync(dir).find((entry) => LICENSE_FILE.test(entry))
  // Mejor que falle la compilación a publicar algo sin su licencia.
  if (!file || !license) throw new Error(`El paquete ${name} no trae su licencia`)
  return { name: NAMES[name] ?? name, version, license, text: read(join(dir, file)) }
}

/** Las dependencias de la app y todo lo que arrastran. */
function packages(root: string): License[] {
  const found = new Map<string, License>()
  const visit = (dir: string) => {
    for (const dependency of Object.keys(manifestOf(dir).dependencies ?? {})) {
      const path = locate(dependency, dir)
      const manifest = manifestOf(path)
      if (found.has(manifest.name)) continue
      found.set(manifest.name, licenseOf(path, manifest))
      visit(path)
    }
  }
  visit(root)
  return [...found.values()]
}

/** Lo que va dentro de la app sin ser un paquete de npm. */
function others(root: string): License[] {
  const document = (file: string) => read(join(root, 'docs/licencias', file))
  return [
    {
      name: 'React Bits',
      version: null,
      license: 'MIT + Commons Clause',
      text: document('ReactBits-LICENSE.md'),
    },
    {
      name: 'AndroidX · Kotlin · Apache Cordova',
      version: null,
      license: 'Apache-2.0',
      text: `${ANDROID_NOTICE}\n\n${document('Apache-2.0.txt')}`,
    },
  ]
}

export function collectLicenses(root: string): License[] {
  return [...packages(root), ...others(root)].sort((a, b) => a.name.localeCompare(b.name, 'en'))
}

/** Ofrece la lista a la app como el módulo `virtual:licenses`. */
export function licensesPlugin(): Plugin {
  const id = 'virtual:licenses'
  const resolved = `\0${id}`
  let root = process.cwd()

  return {
    name: 'commitly:licenses',
    configResolved(config) {
      root = config.root
    },
    resolveId: (source) => (source === id ? resolved : null),
    load: (requested) =>
      requested === resolved
        ? `export const LICENSES = ${JSON.stringify(collectLicenses(root))}`
        : null,
  }
}

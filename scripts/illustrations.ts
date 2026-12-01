/**
 * Prepara las ilustraciones de las metas a partir de láminas de cuatro dibujos sobre fondo blanco:
 * corta cada una, le quita el fondo, la apoya en la misma línea de suelo y la guarda en WebP.
 *
 *   node scripts/illustrations.ts <carpeta con las láminas>
 *
 * Las láminas se llaman `lamina-1.png`, `lamina-2.png`… Un fichero con el nombre de una
 * ilustración (`bike.png`) sustituye solo a ese dibujo.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import type { IllustrationId } from '../src/domain/goal.ts'

/** Qué dibujo hay en cada lámina, de izquierda a derecha y de arriba abajo. */
export const SHEETS: readonly (readonly IllustrationId[])[] = [
  ['read', 'run', 'bike', 'water'],
  ['study', 'exercise', 'meditate', 'sleep'],
  ['wakeUp', 'noSmoking', 'fruit', 'diet'],
  ['journal', 'chores', 'inbox', 'skincare'],
  ['social', 'custom', 'music', 'pet'],
  ['plants', 'art', 'cooking', 'savings'],
]

/** Un sitio de la casilla, en fracciones de su ancho y su alto. */
export type Point = readonly [number, number]

/**
 * Huecos que el trazo encierra pero que son fondo, como el interior de una rueda. Valen para las
 * láminas actuales: si se cambia una, hay que revisar los suyos.
 */
const HOLES: Readonly<Partial<Record<IllustrationId, readonly Point[]>>> = {
  bike: [
    [0.667, 0.774],
    [0.229, 0.778],
    [0.424, 0.822],
    [0.588, 0.45],
    [0.344, 0.68],
    [0.587, 0.556],
    [0.431, 0.56],
    [0.371, 0.596],
    [0.386, 0.502],
  ],
  water: [
    [0.493, 0.792],
    [0.453, 0.173],
  ],
  study: [
    [0.767, 0.584],
    [0.234, 0.565],
    [0.335, 0.881],
    [0.427, 0.81],
    [0.581, 0.81],
  ],
  exercise: [[0.484, 0.829]],
  meditate: [
    [0.37, 0.52],
    [0.649, 0.522],
  ],
  sleep: [[0.499, 0.813]],
  wakeUp: [
    [0.359, 0.571],
    [0.593, 0.842],
    [0.269, 0.912],
  ],
  noSmoking: [[0.446, 0.864]],
  fruit: [[0.526, 0.783]],
  diet: [
    [0.646, 0.563],
    [0.319, 0.559],
    [0.485, 0.813],
  ],
  chores: [
    [0.784, 0.677],
    [0.425, 0.656],
    [0.438, 0.815],
  ],
  inbox: [
    [0.286, 0.811],
    [0.313, 0.643],
    [0.465, 0.701],
  ],
  skincare: [[0.476, 0.783]],
  social: [
    [0.613, 0.699],
    [0.445, 0.505],
    [0.553, 0.846],
    [0.821, 0.612],
    [0.314, 0.791],
    [0.822, 0.819],
  ],
  custom: [[0.365, 0.813]],
  music: [[0.48, 0.792]],
  pet: [
    [0.396, 0.778],
    [0.63, 0.67],
    [0.63, 0.868],
    [0.561, 0.503],
  ],
  plants: [
    [0.644, 0.806],
    [0.2, 0.699],
    [0.496, 0.393],
  ],
  art: [
    [0.531, 0.821],
    [0.815, 0.807],
    [0.716, 0.759],
    [0.604, 0.884],
    [0.747, 0.625],
    [0.777, 0.896],
  ],
  cooking: [
    [0.494, 0.797],
    [0.72, 0.844],
  ],
  savings: [
    [0.356, 0.512],
    [0.523, 0.813],
    [0.201, 0.882],
  ],
}

/** Lado de la imagen final: la tarjeta la enseña a unos 140 px en pantallas de densidad 3. */
export const SIZE = 480
const MARGIN = 16
const GROUND = 452

/** A partir de este valor en los tres colores, un punto cuenta como fondo. */
const BACKGROUND = 240
/** El borde claro que rodea el dibujo se funde en lugar de quedar como un halo. */
const FRINGE = 200

export interface Bitmap {
  /** Cuatro valores por punto: rojo, verde, azul y opacidad. */
  readonly data: Uint8Array
  readonly width: number
  readonly height: number
}

export interface Box {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

const lightness = (data: Uint8Array, index: number) =>
  Math.min(data[index * 4] ?? 0, data[index * 4 + 1] ?? 0, data[index * 4 + 2] ?? 0)

function neighbours(index: number, width: number, height: number): number[] {
  const x = index % width
  const y = Math.floor(index / width)
  return [
    x > 0 ? index - 1 : -1,
    x < width - 1 ? index + 1 : -1,
    y > 0 ? index - width : -1,
    y < height - 1 ? index + width : -1,
  ].filter((other) => other >= 0)
}

/**
 * Hace transparente el blanco que se toca con el borde o con alguno de los huecos señalados. El
 * resto del que queda encerrado por el trazo, como una camiseta o una hoja, se conserva.
 */
export function removeBackground(
  { data, width, height }: Bitmap,
  holes: readonly Point[] = [],
): Bitmap {
  const outside = new Uint8Array(width * height)
  const pending: number[] = []
  const visit = (index: number) => {
    if (outside[index] || lightness(data, index) < BACKGROUND) return
    outside[index] = 1
    pending.push(index)
  }

  for (let x = 0; x < width; x += 1) {
    visit(x)
    visit((height - 1) * width + x)
  }
  for (let y = 0; y < height; y += 1) {
    visit(y * width)
    visit(y * width + width - 1)
  }
  for (const [x, y] of holes) {
    const index = Math.floor(y * height) * width + Math.floor(x * width)
    if (lightness(data, index) < BACKGROUND) {
      throw new Error(`El hueco ${String(x)}, ${String(y)} no es blanco`)
    }
    visit(index)
  }
  for (let index = pending.pop(); index !== undefined; index = pending.pop()) {
    neighbours(index, width, height).forEach(visit)
  }

  const result = new Uint8Array(data)
  outside.forEach((isOutside, index) => {
    if (isOutside) {
      result[index * 4 + 3] = 0
      return
    }
    const light = lightness(data, index)
    if (light <= FRINGE) return
    if (!neighbours(index, width, height).some((other) => outside[other])) return
    const solid = Math.max(0, BACKGROUND - light) / (BACKGROUND - FRINGE)
    result[index * 4 + 3] = Math.max(1, Math.round(255 * solid))
  })
  return { data: result, width, height }
}

/** El rectángulo que ocupa lo que no es transparente, o `null` si no queda nada. */
export function contentBox({ data, width, height }: Bitmap): Box | null {
  let [left, top, right, bottom] = [width, height, -1, -1]
  for (let index = 0; index < width * height; index += 1) {
    if (!data[index * 4 + 3]) continue
    const x = index % width
    const y = Math.floor(index / width)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  if (right < 0) return null
  return { left, top, width: right - left + 1, height: bottom - top + 1 }
}

/** Dónde va un dibujo de ese tamaño: lo más grande que quepa, centrado y sobre el suelo. */
export function placement({ width, height }: { width: number; height: number }): Box {
  const scale = Math.min((SIZE - 2 * MARGIN) / width, (GROUND - MARGIN) / height)
  const size = { width: Math.round(width * scale), height: Math.round(height * scale) }
  return { left: Math.round((SIZE - size.width) / 2), top: GROUND - size.height, ...size }
}

export function quadrants(width: number, height: number): Box[] {
  const [x, y] = [Math.floor(width / 2), Math.floor(height / 2)]
  return [0, 1, 2, 3].map((cell) => {
    const [column, row] = [cell % 2, Math.floor(cell / 2)]
    return {
      left: column * x,
      top: row * y,
      width: column ? width - x : x,
      height: row ? height - y : y,
    }
  })
}

const raw = ({ width, height }: Bitmap) => ({ raw: { width, height, channels: 4 as const } })

async function illustration(
  source: string,
  area: Box | null,
  holes: readonly Point[],
  target: string,
): Promise<void> {
  const image = sharp(source).ensureAlpha()
  const { data, info } = await (area ? image.extract(area) : image)
    .raw()
    .toBuffer({ resolveWithObject: true })
  const cut = removeBackground({ data, width: info.width, height: info.height }, holes)
  const box = contentBox(cut)
  if (!box) throw new Error(`No hay ningún dibujo para ${target}`)

  const place = placement(box)
  const drawing = await sharp(cut.data, raw(cut))
    .extract(box)
    .resize(place.width, place.height)
    .png()
    .toBuffer()

  await sharp({
    create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: drawing, left: place.left, top: place.top }])
    .webp({ quality: 88, alphaQuality: 100, effort: 4 })
    .toFile(target)
}

const find = (folder: string, name: string) =>
  ['png', 'jpg', 'jpeg', 'webp']
    .map((extension) => join(folder, `${name}.${extension}`))
    .find((path) => existsSync(path))

/** Convierte lo que haya en `folder` y devuelve las ilustraciones para las que no hay dibujo. */
export async function buildIllustrations(
  folder: string,
  target: string,
): Promise<IllustrationId[]> {
  const missing: IllustrationId[] = []
  for (const [number, ids] of SHEETS.entries()) {
    const sheet = find(folder, `lamina-${String(number + 1)}`)
    const cells = sheet ? await sharp(sheet).metadata() : null
    const areas = cells ? quadrants(cells.width, cells.height) : []

    for (const [cell, id] of ids.entries()) {
      const single = find(folder, id)
      const source = single ?? sheet
      if (!source) {
        missing.push(id)
        continue
      }
      const area = single ? null : (areas[cell] ?? null)
      // Los huecos se midieron sobre la lámina: un dibujo suelto no los usa.
      const holes = single ? [] : (HOLES[id] ?? [])
      await illustration(source, area, holes, join(target, `${id}.webp`))
    }
  }
  return missing
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2]
  if (!folder) throw new Error('Indica la carpeta con las láminas')
  const target = fileURLToPath(new URL('../design/illustrations', import.meta.url))
  const missing = await buildIllustrations(folder, target)
  if (missing.length > 0) console.log(`Sin dibujo todavía: ${missing.join(', ')}`)
}

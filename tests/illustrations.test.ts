// @vitest-environment node
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, describe, expect, it } from 'vitest'
import type { Bitmap } from '../scripts/illustrations.ts'
import {
  buildIllustrations,
  contentBox,
  placement,
  quadrants,
  removeBackground,
  SHEETS,
  SIZE,
} from '../scripts/illustrations.ts'
import { ILLUSTRATION_IDS } from '../src/domain/goal.ts'

type Color = readonly [number, number, number]

const WHITE: Color = [255, 255, 255]
const INK: Color = [20, 38, 30]

/** Un dibujo hecho de letras: `.` es blanco y `#` es trazo oscuro. */
function bitmap(...rows: string[]): Bitmap {
  const width = rows[0]?.length ?? 0
  const data = new Uint8Array(width * rows.length * 4)
  rows
    .join('')
    .split('')
    .forEach((cell, index) => {
      data.set([...(cell === '#' ? INK : WHITE), 255], index * 4)
    })
  return { data, width, height: rows.length }
}

/** La opacidad de cada punto, con las mismas letras: `.` es transparente. */
function opacity({ data, width, height }: Bitmap): string[] {
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (__, x) => (data[(y * width + x) * 4 + 3] ? '#' : '.')).join(''),
  )
}

describe('quitar el fondo', () => {
  it('borra el blanco de fuera y conserva el que encierra el trazo', () => {
    const drawing = bitmap('.......', '.#####.', '.#...#.', '.#####.', '.......')

    expect(opacity(removeBackground(drawing))).toEqual([
      '.......',
      '.#####.',
      '.#####.',
      '.#####.',
      '.......',
    ])
  })

  it('borra además los huecos que se le señalan, y solo esos', () => {
    const drawing = bitmap('#######', '#..#..#', '#######')

    expect(opacity(removeBackground(drawing, [[0.2, 0.5]]))).toEqual([
      '#######',
      '#..####',
      '#######',
    ])
  })

  it('avisa si un hueco señalado no cae en blanco', () => {
    expect(() => removeBackground(bitmap('###'), [[0.5, 0.5]])).toThrow('no es blanco')
  })

  it('trata como fondo el blanco que no es del todo puro', () => {
    const drawing = bitmap('..#')
    drawing.data.set([247, 246, 248, 255], 0)

    expect(opacity(removeBackground(drawing))).toEqual(['..#'])
  })

  it('no cambia el dibujo original', () => {
    const drawing = bitmap('.#.')
    const before = [...drawing.data]

    removeBackground(drawing)

    expect([...drawing.data]).toEqual(before)
  })
})

describe('recorte y colocación', () => {
  it('encuentra el rectángulo que ocupa el dibujo', () => {
    const drawing = removeBackground(bitmap('.....', '..##.', '..#..', '.....'))

    expect(contentBox(drawing)).toEqual({ left: 2, top: 1, width: 2, height: 2 })
  })

  it('avisa si no queda nada', () => {
    expect(contentBox(removeBackground(bitmap('...', '...')))).toBeNull()
  })

  it.each([
    ['alto', 100, 400],
    ['ancho', 400, 100],
    ['cuadrado', 90, 90],
  ])('un dibujo %s cabe centrado y apoyado en la misma línea de suelo', (_, width, height) => {
    const box = placement({ width, height })

    expect(box.top + box.height).toBe(452)
    expect(Math.abs(box.left * 2 + box.width - SIZE)).toBeLessThanOrEqual(1)
    expect(box.left).toBeGreaterThanOrEqual(16)
    expect(box.top).toBeGreaterThanOrEqual(16)
    expect(box.width / box.height).toBeCloseTo(width / height, 1)
  })

  it('parte la lámina en cuatro, de izquierda a derecha y de arriba abajo', () => {
    expect(quadrants(101, 80)).toEqual([
      { left: 0, top: 0, width: 50, height: 40 },
      { left: 50, top: 0, width: 51, height: 40 },
      { left: 0, top: 40, width: 50, height: 40 },
      { left: 50, top: 40, width: 51, height: 40 },
    ])
  })
})

describe('las láminas', () => {
  it('dan una imagen, y solo una, para cada ilustración de la app', () => {
    expect(SHEETS.flat().toSorted()).toEqual([...ILLUSTRATION_IDS].toSorted())
    expect(SHEETS.every((sheet) => sheet.length === 4)).toBe(true)
  })
})

describe('de las láminas a los ficheros', () => {
  const folders: string[] = []
  const folder = () => {
    const path = mkdtempSync(join(tmpdir(), 'laminas-'))
    folders.push(path)
    return path
  }
  afterEach(() => {
    folders.splice(0).forEach((path) => {
      rmSync(path, { recursive: true, force: true })
    })
  })

  const canvas = (side: number, background: string) =>
    sharp({ create: { width: side, height: side, channels: 3, background } })
  const block = (color: string) => canvas(40, color).png().toBuffer()
  const pixel = async (path: string, x: number, y: number) => [
    ...(await sharp(path)
      .ensureAlpha()
      .extract({ left: x, top: y, width: 1, height: 1 })
      .raw()
      .toBuffer()),
  ]

  it('saca cuatro imágenes con transparencia y deja cambiar una sola', async () => {
    const [source, target] = [folder(), folder()]
    const dark = await block('#14261e')
    await canvas(200, '#ffffff')
      .composite([30, 130].flatMap((top) => [30, 130].map((left) => ({ input: dark, left, top }))))
      .png()
      .toFile(join(source, 'lamina-1.png'))
    await canvas(100, '#ffffff')
      .composite([{ input: await block('#c00000'), left: 30, top: 30 }])
      .png()
      .toFile(join(source, 'bike.png'))

    const missing = await buildIllustrations(source, target)

    expect(readdirSync(target).toSorted()).toEqual(
      ['bike.webp', 'read.webp', 'run.webp', 'water.webp'].toSorted(),
    )
    expect(missing).toEqual(SHEETS.slice(1).flat())
    const read = join(target, 'read.webp')
    expect(await sharp(read).metadata()).toMatchObject({ width: SIZE, height: SIZE })
    expect((await pixel(read, 0, 0))[3]).toBe(0)
    expect((await pixel(read, SIZE / 2, SIZE / 2))[3]).toBe(255)
    const [red = 0, green = 0] = await pixel(join(target, 'bike.webp'), SIZE / 2, SIZE / 2)
    expect(red).toBeGreaterThan(150)
    expect(green).toBeLessThan(60)
  })

  it('avisa si una casilla está en blanco', async () => {
    const [source, target] = [folder(), folder()]
    await canvas(100, '#ffffff').png().toFile(join(source, 'lamina-1.png'))

    await expect(buildIllustrations(source, target)).rejects.toThrow('No hay ningún dibujo')
  })
})

import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { expectAccessible } from './accessibility'
import { watchProblems } from './watch'

test.use({ locale: 'es-ES' })

const SECTIONS = [
  { name: 'Tareas', heading: 'Tu día perfecto!' },
  { name: 'Editar', heading: 'Editar metas' },
  { name: 'Hoy', heading: 'Galardones' },
  { name: 'Año', heading: /^Año \d{4}$/ },
  { name: 'Ajustes', heading: 'Ajustes' },
]

const button = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name, exact: true })

const leftEdge = async (page: Page, name: string) => (await button(page, name).boundingBox())?.x

for (const { name, heading } of SECTIONS) {
  test(`${name}: la sección activa queda sola a la izquierda y es accesible`, async ({
    page,
    baseURL,
  }) => {
    const problems = await watchProblems(page, baseURL)
    await page.goto('/')

    await button(page, name).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(heading)
    // La activa en el margen izquierdo; la más cercana, a más de dos botones de distancia.
    await expect.poll(() => leftEdge(page, name)).toBeLessThan(20)
    for (const other of SECTIONS.filter((section) => section.name !== name)) {
      await expect.poll(() => leftEdge(page, other.name)).toBeGreaterThan(150)
    }
    await expectAccessible(page)
    expect(problems).toEqual([])
  })
}

/** Lo que se ve en un punto de la cabecera: nada del contenido puede asomar por encima. */
const coveredByHeader = (page: Page, x: number, y: number) =>
  page.evaluate(([left, top]) => document.elementFromPoint(left, top)?.closest('header') !== null, [
    x,
    y,
  ] as const)

for (const { screen, steps } of [
  { screen: 'Tareas', steps: ['Tareas'] },
  { screen: 'Ajustes', steps: ['Ajustes'] },
  { screen: 'Licencias', steps: ['Ajustes', 'Licencias'] },
]) {
  test(`${screen}: al desplazarse, la cabecera con el logo no se mueve`, async ({ page }) => {
    // Una pantalla baja, para que todas tengan que desplazarse.
    await page.setViewportSize({ width: 393, height: 480 })
    await page.goto('/')
    for (const step of steps) {
      await page.getByRole('button', { name: new RegExp(`^${step}`) }).click()
    }
    const logo = page.getByRole('img', { name: 'Commitly' })
    const before = await logo.boundingBox()

    const scroller = page.locator('[data-scroller]')
    const scrolled = await scroller.evaluate((element) => {
      element.scrollTo(0, element.scrollHeight)
      return element.scrollTop
    })

    expect(scrolled).toBeGreaterThan(0)
    // Fuera de lo que se desplaza: ni siquiera el estirón del móvil al llegar al final la mueve.
    await expect(scroller.locator('header')).toHaveCount(0)
    expect(await logo.boundingBox()).toEqual(before)
    // Arriba del todo, junto al logo, en el centro y en la esquina contraria.
    for (const [x, y] of [
      [30, 30],
      [200, 2],
      [200, 50],
      [2, 30],
    ] as const) {
      expect(await coveredByHeader(page, x, y), `punto ${x},${y}`).toBe(true)
    }
  })
}

test('la barra se anima al cambiar de sección', async ({ page }) => {
  await page.goto('/')

  await button(page, 'Año').click()

  await page.waitForFunction(() =>
    [...document.querySelectorAll('nav li')].some(
      (item) => getComputedStyle(item).transform !== 'none',
    ),
  )
})

test('no se anima si el móvil pide reducir el movimiento', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  const moved = await page.evaluate(async () => {
    const year = document.querySelector<HTMLButtonElement>('nav button[aria-label="Año"]')
    year?.click()
    let seen = false
    for (let frame = 0; frame < 20; frame += 1) {
      await new Promise(requestAnimationFrame)
      // En los dos primeros fotogramas aún se coloca cada botón; animado, se mueven muchos más.
      if (frame < 2) continue
      seen ||= [...document.querySelectorAll('nav li')].some(
        (item) => getComputedStyle(item).transform !== 'none',
      )
    }
    return seen
  })

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Año \d{4}$/)
  expect(moved).toBe(false)
})

test('usa la tipografía incluida en la app', async ({ page }) => {
  await page.goto('/')

  await expect
    .poll(() =>
      page.evaluate(async () => {
        await document.fonts.ready
        return [...document.fonts]
          .filter((font) => font.status === 'loaded')
          .map((font) => font.style)
          .sort()
      }),
    )
    .toEqual(['italic', 'normal'])
})

test.describe('en un móvil en inglés', () => {
  test.use({ locale: 'en-US' })

  test('muestra los textos en inglés', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Your perfect day!')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })
})

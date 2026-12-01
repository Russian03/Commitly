import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { expectAccessible } from './accessibility'
import { watchProblems } from './watch'

test.use({ locale: 'es-ES' })

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const card = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`^${name} `) })
const title = (page: Page) => page.getByRole('heading', { level: 1 })

async function addPreset(page: Page, name: string) {
  await button(page, 'Añadir nueva meta').click()
  await card(page, name).click()
  await button(page, 'Añadir').click()
}

const expectNoSidewaysScroll = async (page: Page) => {
  const overflow = await page.evaluate(() => {
    const main = document.querySelector('[data-scroller]')
    return main ? main.scrollWidth - main.clientWidth : -1
  })
  expect(overflow).toBe(0)
}

for (const width of [393, 320]) {
  test(`ajustes, privacidad y licencias son accesibles a ${width} px`, async ({
    page,
    baseURL,
  }) => {
    const problems = await watchProblems(page, baseURL)
    await page.setViewportSize({ width, height: 700 })
    await page.goto('/')
    await button(page, 'Ajustes').click()
    await expect(page.getByRole('link', { name: /^Código en GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/Russian03/Commitly',
    )
    await expectAccessible(page)
    await expectNoSidewaysScroll(page)

    await button(page, 'Borrar datos').click()
    await expectAccessible(page)
    await button(page, 'Cancelar').click()

    await page.getByRole('button', { name: /^Privacidad / }).click()
    await expect(title(page)).toHaveText('Privacidad')
    await expect(page.getByRole('navigation')).toBeHidden()
    await expectAccessible(page)
    await expectNoSidewaysScroll(page)
    await button(page, 'Volver').click()

    await page.getByRole('button', { name: /^Licencias / }).click()
    for (const name of [/^React Bits /, /^AndroidX /, /^Inter Tight /]) {
      await page.getByRole('button', { name }).click()
    }
    await expect(page.getByText('TERMS AND CONDITIONS FOR USE')).toBeVisible()
    await expect(page.getByText('SIL OPEN FONT LICENSE Version 1.1')).toBeVisible()
    await expectAccessible(page)
    await expectNoSidewaysScroll(page)
    expect(problems).toEqual([])
  })
}

test('el idioma elegido se conserva al volver a abrir', async ({ page, baseURL }) => {
  const problems = await watchProblems(page, baseURL)
  await page.goto('/')
  await button(page, 'Ajustes').click()

  await page.getByRole('radio', { name: 'English' }).click()

  await expect(title(page)).toHaveText('Settings')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expectAccessible(page)
  await page.reload()
  await expect(title(page)).toHaveAccessibleName('Your perfect day!')

  await button(page, 'Settings').click()
  await page.getByRole('radio', { name: 'English' }).press('ArrowLeft')
  await expect(page.getByRole('radio', { name: 'Español' })).toBeChecked()
  await expect(title(page)).toHaveText('Ajustes')
  expect(problems).toEqual([])
})

test('las licencias caen poco a poco al desplegarlas y se recogen igual', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Ajustes').click()
  await page.getByRole('button', { name: /^Licencias / }).click()
  const toggle = page.getByRole('button', { name: /^React Bits / })
  /** Pulsa y anota, fotograma a fotograma y desde dentro, el alto de lo desplegado. */
  const heights = () =>
    toggle.evaluate(async (element: HTMLElement) => {
      element.scrollIntoView({ block: 'start' })
      element.click()
      const panel = document.getElementById(element.getAttribute('aria-controls') ?? '')
      const seen: number[] = []
      const start = performance.now()
      while (performance.now() - start < 900) {
        await new Promise(requestAnimationFrame)
        if (panel && !panel.hidden) seen.push(Math.round(panel.getBoundingClientRect().height))
      }
      return { seen, hidden: panel?.hidden }
    })

  const opening = await heights()

  // Empieza casi sin alto y crece: no aparece de golpe.
  expect(opening.seen[0]).toBeLessThan(40)
  expect(new Set(opening.seen).size).toBeGreaterThan(4)
  expect(opening.seen.at(-1)).toBeGreaterThan(200)
  await expect(page.getByText('Commons Clause Restriction')).toBeVisible()

  const closing = await heights()

  expect(new Set(closing.seen).size).toBeGreaterThan(4)
  expect(closing.hidden).toBe(true)
  await expect(page.getByText('Commons Clause Restriction')).toHaveCount(0)
})

test('borrar los datos deja la app vacía también al volver a abrir', async ({ page }) => {
  await page.goto('/')
  await addPreset(page, 'Leer 20 páginas')
  await button(page, 'Ajustes').click()

  await button(page, 'Borrar datos').click()
  await button(page, 'Continuar').click()
  await button(page, 'Borrar todo').click()

  await expect(page.getByRole('status')).toHaveText('Datos borrados.')
  await expect(button(page, 'Borrar datos')).toBeFocused()
  await page.reload()
  await button(page, 'Editar').click()
  await expect(page.getByText('Aún no tienes metas.')).toBeVisible()
})

test('dos toques seguidos en el mismo sitio no borran nada', async ({ page }) => {
  await page.goto('/')
  await addPreset(page, 'Leer 20 páginas')
  await button(page, 'Ajustes').click()
  await button(page, 'Borrar datos').click()
  const spot = await button(page, 'Continuar').boundingBox()
  if (!spot) throw new Error('Falta el botón')

  await page.mouse.dblclick(spot.x + spot.width / 2, spot.y + spot.height / 2)

  await button(page, 'Editar').click()
  await expect(card(page, 'Leer 20 páginas')).toBeVisible()
})

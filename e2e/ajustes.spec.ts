import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { expectAccessible } from './accessibility'
import { watchProblems } from './watch'

test.use({ locale: 'es-ES' })

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const card = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`^${name} `) })
const title = (page: Page) => page.getByRole('heading', { level: 1 })
const motionSwitch = (page: Page) => page.getByRole('switch', { name: 'Reducir animaciones' })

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

test('reducir las animaciones desde la app quita efectos y transiciones', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Ajustes').click()

  await motionSwitch(page).click()

  await expect(motionSwitch(page)).toHaveAttribute('aria-checked', 'true')
  await expectAccessible(page)
  await page.reload()
  await addPreset(page, 'Leer 30 min')
  await expect(page.locator('main [data-title]').first()).toBeVisible()
  await card(page, 'Leer 30 min').click()
  // Ni chispas ni transiciones.
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(button(page, 'Hoy')).toHaveCSS('transition-duration', '0s')

  // La barra cambia de golpe: ningún botón pasa por posiciones intermedias.
  const moved = await page.evaluate(async () => {
    document.querySelector<HTMLButtonElement>('nav button[aria-label="Hoy"]')?.click()
    let seen = false
    for (let frame = 0; frame < 20; frame += 1) {
      await new Promise(requestAnimationFrame)
      if (frame < 2) continue
      seen ||= [...document.querySelectorAll('nav li')].some(
        (item) => getComputedStyle(item).transform !== 'none',
      )
    }
    return seen
  })

  expect(moved).toBe(false)
  await expect(page.getByRole('heading', { name: 'Día perfecto', exact: true })).toBeVisible()
  await expect(page.getByTestId('celebration')).toHaveCount(0)
})

test('borrar los datos deja la app vacía también al volver a abrir', async ({ page }) => {
  await page.goto('/')
  await addPreset(page, 'Leer 30 min')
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
  await addPreset(page, 'Leer 30 min')
  await button(page, 'Ajustes').click()
  await button(page, 'Borrar datos').click()
  const spot = await button(page, 'Continuar').boundingBox()
  if (!spot) throw new Error('Falta el botón')

  await page.mouse.dblclick(spot.x + spot.width / 2, spot.y + spot.height / 2)

  await button(page, 'Editar').click()
  await expect(card(page, 'Leer 30 min')).toBeVisible()
})

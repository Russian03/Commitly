import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { expectAccessible } from './accessibility'
import { watchProblems } from './watch'

test.use({ locale: 'es-ES', contextOptions: { reducedMotion: 'reduce' } })

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const title = (page: Page) => page.getByRole('heading', { level: 1 })
/** Una tarjeta se llama por su título seguido del dato. */
const card = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`^${name} `) })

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

test('añadir, marcar y conservar tras volver a abrir', async ({ page, baseURL }) => {
  const problems = await watchProblems(page, baseURL)
  await page.goto('/')

  await addPreset(page, 'Seguir la dieta')
  await addPreset(page, 'Tareas de casa')
  await card(page, 'Seguir la dieta').click()
  await expect(card(page, 'Seguir la dieta')).toHaveAttribute('aria-pressed', 'true')
  await expectAccessible(page)
  await expectNoSidewaysScroll(page)

  await page.reload()

  await expect(card(page, 'Seguir la dieta')).toHaveAttribute('aria-pressed', 'true')
  await expect(card(page, 'Tareas de casa')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-title]')).toHaveText([
    'Tareas de casa',
    'Seguir la dieta',
    'Añadir nueva meta',
  ])
  expect(problems).toEqual([])
})

test('el catálogo y los formularios son accesibles', async ({ page, baseURL }) => {
  const problems = await watchProblems(page, baseURL)
  await page.goto('/')

  await button(page, 'Añadir nueva meta').click()
  await expect(title(page)).toHaveText('Añadir meta')
  await expect(page.getByRole('navigation')).toBeHidden()
  await expectAccessible(page)
  await expectNoSidewaysScroll(page)

  await card(page, 'Crear la mía').click()
  await button(page, 'Añadir').click()
  await expect(page.getByRole('alert')).toHaveText('Escribe un nombre.')
  await expectAccessible(page)
  await expectNoSidewaysScroll(page)

  await page.getByRole('textbox', { name: 'Nombre' }).fill('Tocar la guitarra')
  await page.keyboard.press('Enter')
  await button(page, 'Editar').click()
  await expect(title(page)).toHaveText('Editar metas')
  await expectAccessible(page)
  await expectNoSidewaysScroll(page)

  await card(page, 'Tocar la guitarra').click()
  // Un toque no la elimina: hay que mantenerlo pulsado hasta que se llena.
  await button(page, 'Mantener para eliminar').click()
  await expectAccessible(page)
  await expect(title(page)).toHaveAccessibleName('Editar meta')

  await button(page, 'Mantener para eliminar').click({ delay: 1800 })
  await expect(page.getByRole('status')).toHaveText('Eliminado')
  await expect(page.getByText('Aún no tienes metas.')).toBeVisible()
  await expect(page.locator('[data-sheet]')).toHaveCount(0)
  expect(problems).toEqual([])
})

test('un nombre largo sin espacios no descuadra la pantalla', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')

  await button(page, 'Añadir nueva meta').click()
  await card(page, 'Crear la mía').click()
  await expectNoSidewaysScroll(page)
  await page.getByRole('textbox', { name: 'Nombre' }).fill('W'.repeat(40))
  await button(page, 'Añadir').click()

  await expect(title(page)).toHaveAccessibleName('Tu día perfecto!')
  await expectNoSidewaysScroll(page)
})

test('al desplazarse, nada pasa por debajo de la barra de estado', async ({ page }) => {
  await page.goto('/')
  // Android informa así del margen que ocupa la barra de estado.
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--safe-area-inset-top', '40px')
  })
  for (const name of ['Seguir la dieta', 'Hacer skincare', 'Tareas de casa']) {
    await addPreset(page, name)
  }

  const scroller = page.locator('[data-scroller]')
  await scroller.evaluate((element) => {
    element.scrollTo(0, element.scrollHeight)
  })

  expect((await scroller.boundingBox())?.y).toBeGreaterThanOrEqual(40)
})

test('los días se cambian entrando en la meta y guardando', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await addPreset(page, 'Seguir la dieta')
  await button(page, 'Editar').click()
  await expectNoSidewaysScroll(page)

  await card(page, 'Seguir la dieta').click()
  await button(page, 'Lunes').click()
  await button(page, 'Guardar').click()
  await expect(title(page)).toHaveText('Editar metas')
  await page.reload()
  await button(page, 'Editar').click()

  await expect(card(page, 'Seguir la dieta')).toHaveAccessibleName(
    'Seguir la dieta Mar, mié, jue, vie, sáb, dom',
  )
})

test('Escape cierra las páginas de una en una', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Añadir nueva meta').click()
  await card(page, 'Escribir el diario').click()

  await page.keyboard.press('Escape')
  await expect(title(page)).toHaveText('Añadir meta')
  await page.keyboard.press('Escape')
  await expect(title(page)).toHaveAccessibleName('Tu día perfecto!')
})

test('a las 8:00 la lista pasa al día nuevo sin tocar nada', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 10, 27, 23, 58) })
  await page.goto('/')
  await addPreset(page, 'Seguir la dieta')
  await card(page, 'Seguir la dieta').click()
  await expect(card(page, 'Seguir la dieta')).toHaveAttribute('aria-pressed', 'true')

  // De madrugada siguen las metas de ayer.
  await page.clock.runFor('03:00:00')
  await expect(card(page, 'Seguir la dieta')).toHaveAttribute('aria-pressed', 'true')

  await page.clock.runFor('05:03:00')

  await expect(card(page, 'Seguir la dieta')).toHaveAttribute('aria-pressed', 'false')
})

test('una meta con cantidad se anota con dial y contador y se ve en el año', async ({
  page,
  baseURL,
}) => {
  const problems = await watchProblems(page, baseURL)
  await page.goto('/')
  await addPreset(page, 'Beber agua')
  await addPreset(page, 'Leer')

  await card(page, 'Beber agua').click()
  const dialog = page.getByRole('dialog', { name: 'Beber agua' })
  const dial = dialog.getByRole('slider', { name: 'Cantidad a anotar' })
  await expect(dial).toBeVisible()
  await dial.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expectAccessible(page)
  await dialog.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(dialog).toBeHidden()

  await card(page, 'Leer').click()
  const counter = page.getByRole('dialog', { name: 'Leer' })
  await counter.getByRole('button', { name: 'Más' }).click()
  await counter.getByRole('button', { name: 'Más' }).click()
  await counter.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(counter).toBeHidden()
  await expect(card(page, 'Leer')).toHaveAccessibleName('Leer 2 de 10 páginas')

  await page.getByRole('button', { name: 'Año' }).click()
  await page.getByRole('button', { name: /^\d+ de \w+: Hoy/ }).click()
  const day = page.getByRole('dialog')
  await expect(day.getByText('100 ml de 2 L')).toBeVisible()
  await expect(day.getByText('2 de 10 páginas')).toBeVisible()

  expect(problems).toEqual([])
})

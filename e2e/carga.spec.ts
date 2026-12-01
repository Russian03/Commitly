import { expect, test } from '@playwright/test'
import { watchProblems } from './watch'

test.use({ locale: 'es-ES' })

test('al abrir, la serpentina llega a la «C» y solo entonces entra la app', async ({
  page,
  baseURL,
}) => {
  const problems = await watchProblems(page, baseURL)
  const opened = Date.now()
  await page.goto('/')
  const splash = page.locator('#splash')
  await expect(splash).toHaveAttribute('data-run', '')
  await expect(page.getByRole('navigation')).toBeHidden()
  const landed = await splash.locator('svg').boundingBox()

  await expect(page.getByRole('navigation')).toBeVisible()

  // El vuelo dura 2 s: la app no entra antes.
  expect(Date.now() - opened).toBeGreaterThan(1900)
  await expect(splash).toBeHidden()
  // El logo de la cabecera está justo donde ha quedado el de la carga.
  expect(await page.getByRole('img', { name: 'Commitly' }).boundingBox()).toEqual(landed)
  expect(problems).toEqual([])
})

test('con las animaciones reducidas la app entra enseguida', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  await expect(page.getByRole('navigation')).toBeVisible({ timeout: 1500 })
  await expect(page.locator('#splash')).toBeHidden()
})

test.describe('antes de que cargue el código', () => {
  test.use({ javaScriptEnabled: false })

  test('la pantalla de carga ya está ahí', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('#splash')).toBeVisible()
    await expect(page.locator('#splash path')).toHaveCount(2)
  })
})

import { expect, test, type Page } from '@playwright/test'

const ICA_POINT = '/?point=-14.0639,-75.7286'

const trackErrors = (page: Page) => {
  const errors: string[] = []
  page.on('pageerror', ({ message }) => errors.push(message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

const search = (page: Page) => page.getByRole('combobox', { name: 'Dónde' })

test('shows the level of a shared point and its other hazards', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto(ICA_POINT)
  await expect(page.getByRole('heading', { name: 'Nivel alto de inundación' })).toBeVisible()
  await expect(page.getByText('Distrito de Ica', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Sismo y tsunami Muy alto/ })).toBeAttached()
  await expect(page.getByText('Consultando')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('finds a district and restores it from the link', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  await search(page).fill('tinguina')
  await page.getByRole('option', { name: /La Tinguiña/ }).click()
  await expect(page.getByRole('heading', { name: 'La Tinguiña' })).toBeVisible()
  await expect(page).toHaveURL(/place=\d{6}/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'La Tinguiña' })).toBeVisible()
  expect(errors).toEqual([])
})

test('finds an address and flies to it', async ({ page }) => {
  await page.route('**/api/addresses?*', (route) =>
    route.fulfill({
      json: [
        {
          id: 'larco',
          name: 'Avenida José Larco 345',
          detail: 'Miraflores, Lima',
          lng: -77.0288,
          lat: -12.1209,
          precision: 'exact',
        },
      ],
    }),
  )
  await page.goto('/')
  await search(page).fill('av larco 345')
  await page.getByRole('option', { name: /Larco 345/ }).click()
  await expect(page.getByText(/Avenida José Larco 345\. Distrito de Miraflores/)).toBeVisible()
  await expect(page).toHaveURL(/map=-12\.1\d+,-77\.0\d+,14\.5.*point=-12\.1209,-77\.0288/)
})

test('goes to an address with the keyboard and remembers it', async ({ page }) => {
  await page.route('**/api/addresses?*', (route) =>
    route.fulfill({
      json: [
        {
          id: 'sol',
          name: 'Avenida El Sol 400',
          detail: 'Cusco',
          lng: -71.977,
          lat: -13.52,
          precision: 'approximate',
        },
      ],
    }),
  )
  await page.goto('/')
  await search(page).fill('av el sol 400 cusco')
  await search(page).press('Enter')
  await expect(page.getByText(/Avenida El Sol 400 \(aproximado\)\. Distrito de/)).toBeVisible()
  await expect(search(page)).toHaveValue('Avenida El Sol 400 (aproximado)')
  await search(page).click()
  const recent = page.getByRole('group', { name: 'Búsquedas recientes' })
  await expect(recent.getByRole('option', { name: /Avenida El Sol 400/ })).toBeVisible()
  await search(page).press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
})

test('suggests places for the hazard on screen', async ({ page }) => {
  await page.goto('/?hazard=landslide')
  await search(page).click()
  await page.getByRole('option', { name: /Lurigancho, Lima.*67 % de su área/ }).click()
  await expect(page.getByRole('heading', { name: 'Lurigancho' })).toBeVisible()
  await expect(page).toHaveURL(/hazard=landslide.*place=150118/)
})

test('explains why the location is missing', async ({ page, context }) => {
  await context.clearPermissions()
  await page.goto('/')
  await search(page).click()
  await page.getByRole('option', { name: /Cerca de ti/ }).click()
  await expect(page.getByRole('search').getByText(/No pudimos leer tu ubicación/)).toBeVisible()
})

test('says when the address service is down', async ({ page }) => {
  await page.route('**/api/addresses?*', (route) => route.fulfill({ status: 502, json: {} }))
  await page.goto('/')
  await search(page).fill('zzzz 123')
  await expect(page.getByText('No se pudo buscar. Revisa tu conexión.')).toBeVisible()
})

const HAZARD_TITLES = [
  ['Deslizamientos', '¿Tu barrio puede sufrir un deslizamiento?'],
  ['Sismo y tsunami', '¿Qué tan propenso es tu distrito a los sismos?'],
  ['Fallas', '¿Hay una falla geológica cerca de ti?'],
  ['Volcanes', '¿Vives cerca de un volcán?'],
  ['Frío', '¿Cuántos días de helada tiene tu zona?'],
  ['Lluvias', '¿Cuánto llueve en tu zona?'],
] as const

test('switches between every hazard without errors', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  await page.getByRole('region', { name: 'Mapa de peligros del Perú' }).waitFor()
  for (const [label, title] of HAZARD_TITLES) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await page.waitForLoadState('networkidle')
  }
  await expect(page).toHaveURL(/hazard=rain/)
  expect(errors).toEqual([])
})

test('answers when the map is clicked', async ({ page, isMobile }) => {
  await page.goto('/?map=-14.0639,-75.7286,13')
  const map = page.getByRole('region', { name: 'Mapa de peligros del Perú' })
  await map.waitFor()
  await page.waitForLoadState('networkidle')
  await map.click({ position: isMobile ? { x: 200, y: 260 } : { x: 800, y: 400 } })
  await expect(page.getByRole('button', { name: 'Compartir', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/point=/)
})

test('turns a layer off and keeps it in the link', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Capas/ }).first().click()
  await page.getByRole('switch', { name: /Puntos críticos/ }).click()
  await expect(page).toHaveURL(/layers=zones,tsunami(&|$)/)
  await page.getByRole('button', { name: 'Cerrar capas' }).click()
  await expect(page.getByRole('complementary', { name: 'Capas' })).toBeHidden()
})

test('builds an image of a district', async ({ page }) => {
  await page.goto('/?place=110101')
  await page.getByRole('button', { name: 'Compartir', exact: true }).click()
  await expect(page.getByRole('img', { name: /Inundación: Ica/ })).toBeVisible({
    timeout: 30_000,
  })
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Descargar' }).click()
  expect((await download).suggestedFilename()).toBe('riesgo-peru-flood-ica-110101.png')
})

test('reports a failed query instead of hiding it', async ({ page }) => {
  await page.route('**/flood-detail.pmtiles', (route) => route.abort())
  await page.goto(ICA_POINT)
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible()
})

test('respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await search(page).fill('tinguina')
  await page.getByRole('option', { name: /La Tinguiña/ }).click()
  await expect(page).toHaveURL(/map=-14\.\d+,-75\.\d+,1[0-9.]+.*place=\d{6}/)
})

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

const search = (page: Page) => page.getByRole('combobox', { name: 'Busca un lugar' })

test('shows the level of a shared point and its other maps', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto(ICA_POINT)
  await expect(page.getByRole('heading', { name: 'Nivel alto de inundación' })).toBeVisible()
  await expect(page.getByText('Distrito de Ica', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Sismos Severa/ })).toBeAttached()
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
  await expect(page).toHaveURL(/map=-12\.1\d+,-77\.0\d+,16\.5.*point=-12\.1209,-77\.0288/)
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

test('suggests places for the map on screen', async ({ page }) => {
  await page.goto('/?hazard=landslide')
  await search(page).click()
  await page.getByRole('option', { name: /Lurigancho, Lima.*67 % de su área/ }).click()
  await expect(page.getByRole('heading', { name: 'Lurigancho' })).toBeVisible()
  await expect(page).toHaveURL(/layer=landslide.*place=150118/)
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

const FEATURED_MAPS = [
  ['Deslizamientos', '¿Tu barrio puede sufrir un deslizamiento?'],
  ['Sismos', '¿Qué tan fuerte puede temblar en tu zona?'],
  ['Tsunami', '¿Tu distrito tiene peligro de tsunami?'],
] as const

const MENU_MAPS = [
  ['Puntos críticos de ríos', '¿Qué tramos de río son críticos cerca de ti?'],
  ['Huaicos y derrumbes', '¿Dónde ya hubo huaicos y derrumbes?'],
  ['Sismos de este año', '¿Dónde ha temblado este año?'],
  ['Energía en el mar', '¿Dónde se acumula energía en el mar?'],
  ['Sismos históricos', '¿Dónde hubo sismos en el pasado?'],
  ['Sismos por distrito', '¿Qué tan propenso es tu distrito a los sismos?'],
  ['Fallas geológicas', '¿Hay una falla geológica cerca de ti?'],
  ['Peligro volcánico', '¿Qué zonas están más expuestas a una erupción?'],
  ['Volcanes activos', '¿Qué volcanes del Perú son activos?'],
  ['Volcanes potenciales', '¿Qué volcanes podrían activarse?'],
  ['Heladas', '¿Cuántos días de helada tiene tu zona?'],
  ['Lluvia anual', '¿Cuánto llueve en tu zona?'],
] as const

const layerMenu = (page: Page) => page.getByRole('dialog', { name: 'Todos los mapas' })

const openLayerMenu = async (page: Page) => {
  await page.locator('button[popovertarget="layer-menu"]:visible').last().click()
  await expect(layerMenu(page)).toBeVisible()
}

test('switches between every map without errors', async ({ page }) => {
  test.slow()
  const errors = trackErrors(page)
  await page.goto('/')
  await page.getByRole('region', { name: 'Mapa de peligros del Perú' }).waitFor()
  for (const [label, title] of FEATURED_MAPS) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
  }
  for (const [label, title] of MENU_MAPS) {
    await openLayerMenu(page)
    await layerMenu(page).getByRole('button', { name: label, exact: true }).click()
    await expect(layerMenu(page)).toBeHidden()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await page.waitForLoadState('networkidle')
  }
  await expect(page).toHaveURL(/layer=rain/)
  expect(errors).toEqual([])
})

test('explains the shaking on land and the energy stored at sea', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/?layer=earthquake&point=-13.9000,-76.0500')
  await expect(page.getByRole('heading', { name: 'Sacudida severa' })).toBeVisible()
  await page.goto('/?layer=earthquake&point=-11.5000,-78.1000')
  await expect(page.getByText('Este punto está fuera del Perú')).toBeVisible()
  await page.goto('/?layer=plate-coupling&point=-11.5000,-78.1000')
  await expect(page.getByRole('heading', { name: /Energía acumulada (muy )?alta/ })).toBeVisible()
  await expect(page.getByText('En el mar o fuera del Perú')).toBeVisible()
  expect(errors).toEqual([])
})

test('keeps the search above the panel and both below the header', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The search is part of the header on phones')
  await page.goto('/')
  const [header, bar, panel] = await Promise.all(
    [page.getByRole('banner'), page.getByRole('search'), page.getByRole('main')].map((part) =>
      part.boundingBox(),
    ),
  )
  expect(bar?.y).toBeGreaterThan((header?.y ?? 0) + (header?.height ?? 0))
  expect(panel?.y).toBeGreaterThan((bar?.y ?? 0) + (bar?.height ?? 0))
  expect([panel?.x, panel?.width]).toEqual([bar?.x, bar?.width])
})

const recordCard = (page: Page) =>
  page.getByRole('region', { name: 'Detalle del punto' }).filter({ visible: true })

test('tells the story of each case registered at a point', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/?point=-14.809041,-74.894175')
  const card = recordCard(page)
  await expect(card.getByRole('heading', { name: 'Inundación de río' })).toBeVisible()
  await expect(card.getByText('Nasca, Nasca, Ica')).toBeVisible()
  await expect(card.getByText(/Restos de defensas ribereñas/)).toBeVisible()
  await expect(card.getByText('Fuente: INGEMMET')).toBeVisible()
  await card.getByRole('button', { name: 'Caso siguiente' }).click()
  await expect(card.getByText('2 de 2 en este punto')).toBeVisible()
  await expect(card.getByRole('heading', { name: 'Erosión de ribera' })).toBeVisible()
  expect(errors).toEqual([])
})

test('names a point on hover and opens it with a click', async ({ page, isMobile }) => {
  test.skip(isMobile, 'There is no pointer on phones')
  await page.goto('/?map=-13.45604,-75.95319,12')
  const map = page.getByRole('region', { name: 'Mapa de peligros del Perú' })
  await map.waitFor()
  await page.waitForLoadState('networkidle')
  const box = await map.boundingBox()
  const center = { x: (box?.width ?? 0) / 2, y: (box?.height ?? 0) / 2 }
  await expect(async () => {
    await map.hover({ position: { x: center.x + 40, y: center.y } })
    await map.hover({ position: center })
    await expect(page.getByRole('tooltip')).toContainText('Zona crítica', { timeout: 500 })
  }).toPass()
  await map.click({ position: center })
  await expect(recordCard(page).getByText(/Erosión en el talud inferior/)).toBeVisible()
  await recordCard(page).getByRole('button', { name: 'Cerrar el detalle' }).click()
  await expect(recordCard(page)).toBeHidden()
  await expect(page).toHaveURL(/point=/)
})

test('says how firm the soil is in a studied city', async ({ page }) => {
  await page.goto('/?layer=earthquake&point=-12.0455,-76.9250')
  await expect(page.getByRole('heading', { name: 'Sacudida severa' })).toBeVisible()
  await expect(page.getByText(/dureza media.*Estudio de CISMID-UNI, 2025/)).toBeVisible()
})

test('shows the damage of a block with the report that proves it', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/?layer=building-damage&point=-12.0166,-77.0015')
  await expect(page.getByRole('heading', { name: 'Nivel III: moderado' })).toBeVisible()
  await expect(page.getByText('30 a 60 %')).toBeVisible()
  const report = page.getByRole('link', { name: /San Juan de Lurigancho.*Ver el informe/ })
  await expect(report).toHaveAttribute('href', /sigrid\.cenepred\.gob\.pe.*\/documento\/28$/)
  await page.goto('/?layer=building-damage&point=-14.0639,-75.7286')
  await expect(page.getByRole('heading', { name: 'Sin estudio en este punto' })).toBeVisible()
  expect(errors).toEqual([])
})

test('opens old links that name the hazard', async ({ page }) => {
  await page.goto('/?hazard=volcano&layers=zones')
  await expect(
    page.getByRole('heading', { name: '¿Qué zonas están más expuestas a una erupción?' }),
  ).toBeVisible()
})

test('closes the map menu with the keyboard and keeps the color intensity', async ({ page }) => {
  await page.goto('/')
  await openLayerMenu(page)
  await page.getByRole('slider', { name: 'Intensidad del color' }).press('End')
  await expect(page).toHaveURL(/opacity=100/)
  await page.keyboard.press('Escape')
  await expect(layerMenu(page)).toBeHidden()
})

test('clears the selected place from the search bar', async ({ page }) => {
  await page.goto('/?place=110101')
  await expect(search(page)).toHaveValue('Ica')
  await page.getByRole('button', { name: 'Borrar la búsqueda' }).click()
  await expect(page.getByRole('heading', { name: '¿Tu barrio se puede inundar?' })).toBeVisible()
  await expect(search(page)).toHaveValue('')
})

test('keeps the title and the actions in view while the panel scrolls', async ({ page }) => {
  await page.goto('/?place=150118&layer=landslide')
  const panel = page.getByRole('main')
  const source = panel.getByRole('heading', { name: 'Compruébalo en la fuente' })
  await expect(page.getByRole('heading', { name: 'Lurigancho' })).toBeVisible()
  await source.scrollIntoViewIfNeeded()
  await expect(source).toBeInViewport()
  await expect(page.getByRole('heading', { name: 'Lurigancho' })).toBeInViewport()
  await expect(panel.getByRole('button', { name: 'Cerrar' })).toBeInViewport()
  await expect(panel.getByRole('button', { name: 'Compartir', exact: true })).toBeInViewport()
})

test('keeps the option chosen with the arrows in view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 620 })
  await page.goto('/?layer=earthquake')
  await search(page).click()
  const last = page.getByRole('option').last()
  await expect(last).not.toBeInViewport({ ratio: 1 })
  await search(page).press('ArrowUp')
  await expect(last).toHaveAttribute('aria-selected', 'true')
  await expect(last).toBeInViewport({ ratio: 1 })
  await search(page).press('ArrowDown')
  await expect(page.getByRole('option').first()).toBeInViewport({ ratio: 1 })
})

test('answers when the map is clicked', async ({ page, isMobile }) => {
  await page.goto('/?map=-14.0639,-75.7286,13')
  const map = page.getByRole('region', { name: 'Mapa de peligros del Perú' })
  await map.waitFor()
  await page.waitForLoadState('networkidle')
  await map.click({ position: isMobile ? { x: 240, y: 330 } : { x: 800, y: 420 } })
  await expect(page.getByRole('button', { name: 'Compartir', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/point=/)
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

test('keeps the credits of the map in view', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.mapboxgl-ctrl-logo:visible')).toBeInViewport({ ratio: 1 })
  const credits = page.getByRole('group', { name: 'Créditos del mapa' })
  for (const name of ['© Mapbox', '© OpenStreetMap', 'Mejorar este mapa'])
    await expect(credits.getByRole('link', { name })).toBeInViewport({ ratio: 1 })
})

test('separates the districts without data from the safe ones', async ({ page }) => {
  await page.goto('/?place=22')
  await expect(page.getByText(/15 de 78 distritos no tienen datos de inundación/)).toBeVisible()
})

test('hides the rain stations, which are not updated every hour', async ({ page }) => {
  await page.goto('/?layer=rain-stations')
  await expect(page.getByRole('heading', { name: '¿Tu barrio se puede inundar?' })).toBeVisible()
  await openLayerMenu(page)
  await expect(layerMenu(page).getByRole('button', { name: 'Estaciones de lluvia' })).toHaveCount(0)
})

test('explains the map in a dialog with its sources', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Cómo leer este mapa' }).click()
  const dialog = page.getByRole('dialog', { name: 'Cómo leer este mapa' })
  await expect(dialog.getByText('Punto crítico de río')).toBeVisible()
  await expect(dialog.getByText(/Descargado el/).first()).toBeVisible()
  await expect(dialog.getByRole('link', { name: '© Mapbox' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('reframes the map of the image before sharing it', async ({ page }) => {
  await page.goto('/?place=110101')
  await page.getByRole('button', { name: 'Compartir', exact: true }).click()
  await page.getByRole('button', { name: 'Ajustar el mapa' }).click()
  await expect(page.getByRole('application')).toBeVisible()
  await page.getByRole('button', { name: 'Acercar la imagen' }).click()
  await page.getByRole('button', { name: 'Usar encuadre' }).click()
  await expect(page.getByRole('link', { name: 'Descargar' })).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Restablecer' }).click()
  await expect(page.getByRole('button', { name: 'Restablecer' })).toBeHidden()
})

test('credits the author with a link to their profile', async ({ page, isMobile }) => {
  await page.goto('/')
  if (isMobile) await openLayerMenu(page)
  await expect(page.locator('a[href="https://x.com/eslimdaga"]:visible')).toHaveAccessibleName(
    /Hecho por Eslim/,
  )
})

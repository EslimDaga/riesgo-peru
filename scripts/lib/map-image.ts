import type { RasterLayer } from '../sources.ts'
import type { Feature } from './arcgis.ts'
import { readBitmap } from './bitmap.ts'
import type { Http } from './http.ts'

const BACKGROUND_MINIMUM = 240
const COORDINATE_DIGITS = 6

const round = (value: number) => Number(value.toFixed(COORDINATE_DIGITS))

const exportUrl = ({ url, sublayer, box, cell }: RasterLayer) => {
  const [west, south, east, north] = box
  const size = [east - west, north - south].map((span) => Math.round(span / cell))
  return `${url}/export?${new URLSearchParams({
    bbox: box.join(),
    bboxSR: '4326',
    imageSR: '4326',
    size: size.join(),
    format: 'bmp',
    layers: `show:${sublayer}`,
    f: 'image',
  })}`
}

const toHex = (color: readonly number[]) =>
  `#${color.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`

export const fetchColoredCells = async (http: Http, layer: RasterLayer): Promise<Feature[]> => {
  const { width, height, colorAt } = readBitmap(await http.image(exportUrl(layer)))
  const [west, , , north] = layer.box
  const cells: Feature[] = []
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const color = colorAt(x, y)
      if (Math.min(...color) >= BACKGROUND_MINIMUM) continue
      const coordinates = [west + (x + 0.5) * layer.cell, north - (y + 0.5) * layer.cell].map(round)
      cells.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates },
        properties: { color: toHex(color) },
      })
    }
  return cells
}

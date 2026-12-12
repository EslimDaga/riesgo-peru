import { toTilePosition, type TileAddress } from './tile-math.ts'
import type { MapView } from './url-state.ts'

export type Padding = { top: number; right: number; bottom: number; left: number }
export type Viewport = { width: number; height: number; padding: Padding }

type TileGrid = { tilePixels: number; maxZoom: number; rounded: boolean }

const BASE_TILE_PIXELS = 512

const range = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index)

export const visibleTiles = (
  view: MapView,
  { width, height, padding }: Viewport,
  { tilePixels, maxZoom, rounded }: TileGrid,
): TileAddress[] => {
  const ideal = view.zoom + Math.log2(BASE_TILE_PIXELS / tilePixels)
  const zoom = Math.min(maxZoom, rounded ? Math.round(ideal) : Math.floor(ideal))
  const scale = tilePixels * 2 ** (ideal - zoom)
  const { x, y, u, v } = toTilePosition(view, zoom)
  const centerX = (padding.left + width - padding.right) / 2
  const centerY = (padding.top + height - padding.bottom) / 2
  const columns = range(
    Math.floor(x + u - centerX / scale),
    Math.floor(x + u + (width - centerX) / scale),
  )
  const rows = range(
    Math.floor(y + v - centerY / scale),
    Math.floor(y + v + (height - centerY) / scale),
  )
  return columns.flatMap((column) => rows.map((row) => ({ zoom, x: column, y: row })))
}

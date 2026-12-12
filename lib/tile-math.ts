import type { LngLat } from './url-state.ts'

export type TileAddress = { zoom: number; x: number; y: number }
export type TilePosition = TileAddress & { u: number; v: number }

const toRadians = (degrees: number) => (degrees * Math.PI) / 180
const toDegrees = (radians: number) => (radians * 180) / Math.PI

export const toTilePosition = ({ lng, lat }: LngLat, zoom: number): TilePosition => {
  const size = 2 ** zoom
  const column = ((lng + 180) / 360) * size
  const row = ((1 - Math.asinh(Math.tan(toRadians(lat))) / Math.PI) / 2) * size
  const x = Math.floor(column)
  const y = Math.floor(row)
  return { zoom, x, y, u: column - x, v: row - y }
}

export const fromTilePosition = ({ zoom, x, y, u, v }: TilePosition): LngLat => {
  const size = 2 ** zoom
  return {
    lng: ((x + u) / size) * 360 - 180,
    lat: toDegrees(Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + v)) / size)))),
  }
}

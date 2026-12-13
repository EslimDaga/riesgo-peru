import { BASE_PATH, withBasePath } from './base-path'

export const REMOTE_DATA_URL = process.env.NEXT_PUBLIC_TILES_URL

export const tilesUrl = (file: string) => `${REMOTE_DATA_URL ?? withBasePath('/tiles')}/${file}`

export const placeProfileUrl = (code: string) =>
  `${REMOTE_DATA_URL ?? BASE_PATH}/places/${code}.json`

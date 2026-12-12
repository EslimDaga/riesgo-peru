export const REMOTE_DATA_URL = process.env.NEXT_PUBLIC_TILES_URL

export const tilesUrl = (file: string) => `${REMOTE_DATA_URL ?? '/tiles'}/${file}`

export const placeProfileUrl = (code: string) => `${REMOTE_DATA_URL ?? ''}/places/${code}.json`

import { resolve } from 'node:path'

const DATA_DIR = resolve(import.meta.dirname, '../../data')

export const CATALOG_PATH = resolve(DATA_DIR, 'catalog.json')
export const EXTRACT_CACHE_DIR = resolve(DATA_DIR, 'cache/extract')
export const NDJSON_DIR = resolve(DATA_DIR, 'ndjson')
export const NORMALIZED_DIR = resolve(DATA_DIR, 'cache/normalized')
export const TILE_CACHE_DIR = resolve(DATA_DIR, 'cache/tiles')
export const TILES_DIR = resolve(DATA_DIR, 'tiles')
export const MANIFEST_PATH = resolve(DATA_DIR, 'manifest.json')
export const BUILD_CACHE_DIR = resolve(DATA_DIR, 'cache/build')
export const MANUAL_DIR = resolve(DATA_DIR, 'raw/sigrid')
export const PLACES_PATH = resolve(import.meta.dirname, '../../public/places.json')
export const PROFILES_DIR = resolve(import.meta.dirname, '../../public/places')
export const UPDATE_LOCK_PATH = resolve(DATA_DIR, 'cache/update.lock')
export const LOGS_DIR = resolve(DATA_DIR, 'logs')
export const CERTIFICATES_PATH = resolve(import.meta.dirname, '../certs/sectigo-ov-r36.pem')

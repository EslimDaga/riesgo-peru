import type { SavedOption } from './search-options.ts'

const STORAGE_KEY = 'recent-searches'
const MAX_RECENT = 3

const isText = (value: unknown) => typeof value === 'string'

const isPoint = (value: unknown) => {
  const { lng, lat } = Object(value)
  return Number.isFinite(lng) && Number.isFinite(lat)
}

const isSavedOption = (value: unknown): value is SavedOption => {
  const { kind, id, name, detail, code, label, point } = Object(value)
  const hasText = [id, name, detail].every(isText)
  if (kind === 'place') return hasText && isText(code)
  return kind === 'address' && hasText && isText(label) && isPoint(point)
}

export const parseRecentSearches = (content: string | null): SavedOption[] => {
  try {
    const saved: unknown = JSON.parse(content ?? '[]')
    return Array.isArray(saved) ? saved.filter(isSavedOption).slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

export const withRecentSearch = (recent: readonly SavedOption[], option: SavedOption) =>
  [option, ...recent.filter(({ id }) => id !== option.id)].slice(0, MAX_RECENT)

export const readRecentSearches = () => {
  try {
    return parseRecentSearches(localStorage.getItem(STORAGE_KEY))
  } catch {
    return []
  }
}

export const saveRecentSearch = (option: SavedOption) => {
  try {
    const recent = withRecentSearch(readRecentSearches(), option)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recent))
  } catch {
    return
  }
}

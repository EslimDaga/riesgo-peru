export const createRecentCache = <T>(capacity: number) => {
  const entries = new Map<string, T>()
  const pending = new Map<string, Promise<T>>()

  const remember = (key: string, value: T) => {
    entries.delete(key)
    entries.set(key, value)
    const oldest = entries.keys().next()
    if (entries.size > capacity && !oldest.done) entries.delete(oldest.value)
    return value
  }

  const request = async (key: string, load: () => Promise<T>) => {
    const promise = load()
    pending.set(key, promise)
    try {
      return remember(key, await promise)
    } finally {
      if (pending.get(key) === promise) pending.delete(key)
    }
  }

  const read = async (key: string, load: () => Promise<T>): Promise<T> => {
    const cached = entries.get(key)
    if (cached !== undefined) return remember(key, cached)
    const shared = pending.get(key)
    return shared ? shared.catch(() => request(key, load)) : request(key, load)
  }

  return { read }
}

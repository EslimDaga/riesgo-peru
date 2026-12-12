import { setTimeout as pause } from 'node:timers/promises'

const MAX_ATTEMPTS = 4
const RETRY_DELAY_MS = 2000

export const withRetries = async <T>(task: () => Promise<T>, attempt = 1): Promise<T> => {
  try {
    return await task()
  } catch (error) {
    if (attempt === MAX_ATTEMPTS) throw error
    await pause(RETRY_DELAY_MS * attempt)
    return withRetries(task, attempt + 1)
  }
}

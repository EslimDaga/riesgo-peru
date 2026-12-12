import { useSyncExternalStore } from 'react'
import type { Theme } from '@/lib/theme'

const subscribe = (notify: () => void) => {
  const observer = new MutationObserver(notify)
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
  return () => observer.disconnect()
}

const readTheme = (): Theme =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light'

export const useTheme = (): Theme => useSyncExternalStore(subscribe, readTheme, () => 'light')

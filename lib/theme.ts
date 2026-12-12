export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'theme'

export const THEME_SCRIPT = `try{const t=localStorage.getItem('${THEME_STORAGE_KEY}');document.documentElement.classList.toggle('dark',t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches)}catch{}`

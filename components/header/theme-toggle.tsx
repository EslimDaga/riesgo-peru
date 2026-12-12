'use client'

import { Moon02Icon, Sun03Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/icon'
import { THEME_STORAGE_KEY } from '@/lib/theme'

const toggleTheme = () => {
  const dark = document.documentElement.classList.toggle('dark')
  localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light')
}

const revealTheme = (button: HTMLButtonElement) => {
  if (!('startViewTransition' in document)) return toggleTheme()
  const { left, top, width, height } = button.getBoundingClientRect()
  const { style } = document.documentElement
  style.setProperty('--reveal-x', `${left + width / 2}px`)
  style.setProperty('--reveal-y', `${top + height / 2}px`)
  document.startViewTransition(toggleTheme)
}

export const ThemeToggle = () => (
  <button
    type="button"
    aria-label="Cambiar entre modo claro y oscuro"
    onClick={(event) => revealTheme(event.currentTarget)}
    className="grid size-11 place-items-center rounded-full bg-secondary transition-[scale,background-color] duration-200 ease-spring hover:bg-border active:scale-90"
  >
    <Icon icon={Moon02Icon} size={19} className="dark:hidden" />
    <Icon icon={Sun03Icon} size={19} className="hidden dark:block" />
  </button>
)

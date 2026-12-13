'use client'

import { Moon02Icon, Sun03Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/icon'
import { THEME_STORAGE_KEY } from '@/lib/theme'
import { ICON_BUTTON } from './icon-button'

const REVEAL_CLASS = 'theme-reveal'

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
  const { classList } = document.documentElement
  classList.add(REVEAL_CLASS)
  void document
    .startViewTransition(toggleTheme)
    .finished.finally(() => classList.remove(REVEAL_CLASS))
}

export const ThemeToggle = () => (
  <button
    type="button"
    aria-label="Cambiar entre modo claro y oscuro"
    onClick={(event) => revealTheme(event.currentTarget)}
    className={ICON_BUTTON}
  >
    <Icon icon={Moon02Icon} size={21} className="dark:hidden" />
    <Icon icon={Sun03Icon} size={21} className="hidden dark:block" />
  </button>
)

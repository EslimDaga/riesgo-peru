'use client'

import type { CSSProperties } from 'react'
import { Toaster } from 'sonner'
import { useTheme } from '@/hooks/use-theme'

const TOAST_STYLE = {
  '--normal-bg': 'var(--card)',
  '--normal-text': 'var(--card-foreground)',
  '--normal-border': 'var(--border)',
  '--border-radius': '1rem',
  fontFamily: 'inherit',
} as CSSProperties

export const AppToaster = () => (
  <Toaster
    theme={useTheme()}
    position="top-center"
    offset={{ top: 88 }}
    mobileOffset={{ top: 'calc(env(safe-area-inset-top) + 0.75rem)', left: 12, right: 12 }}
    style={TOAST_STYLE}
    toastOptions={{
      classNames: {
        toast: 'shadow-float! text-[15px]! leading-5.5!',
        description: 'text-muted-foreground!',
      },
    }}
  />
)

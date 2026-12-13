import { ViewTransition, type ReactNode } from 'react'

export const NAV_FORWARD = ['nav-forward']
export const NAV_BACK = ['nav-back']

const DIRECTIONS = { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' }

export const PageTransition = ({ children }: { children: ReactNode }) => (
  <ViewTransition enter={DIRECTIONS} exit={DIRECTIONS} default="none">
    {children}
  </ViewTransition>
)

export const SharedBrand = ({ children }: { children: ReactNode }) => (
  <ViewTransition name="brand" share="morph" default="none">
    {children}
  </ViewTransition>
)

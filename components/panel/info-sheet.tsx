'use client'

import { clsx } from 'cn/lite'
import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { useMapStore, type SheetSize } from '@/lib/map-store'

const SHEET_HEIGHTS: Record<SheetSize, number> = { peek: 26, half: 48, full: 84 }
const SIZES = ['peek', 'half', 'full'] as const satisfies readonly SheetSize[]
const MIN_DRAG_SHARE = 1

const nearestSize = (height: number) =>
  SIZES.reduce((best, size) =>
    Math.abs(SHEET_HEIGHTS[size] - height) < Math.abs(SHEET_HEIGHTS[best] - height) ? size : best,
  )

const toViewportShare = (pixels: number) => (pixels / window.innerHeight) * 100

export const InfoSheet = ({ children }: { children: ReactNode }) => {
  const size = useMapStore((state) => state.sheet)
  const setSheet = useMapStore((state) => state.setSheet)
  const startY = useRef<number | null>(null)
  const dragged = useRef(false)
  const [drag, setDrag] = useState(0)
  const height = Math.min(90, Math.max(12, SHEET_HEIGHTS[size] + drag))

  const handleDown = (event: PointerEvent<HTMLButtonElement>) => {
    startY.current = event.clientY
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleMove = (event: PointerEvent) => {
    if (startY.current !== null) setDrag(toViewportShare(startY.current - event.clientY))
  }

  const handleUp = () => {
    dragged.current = Math.abs(drag) > MIN_DRAG_SHARE
    if (dragged.current) setSheet(nearestSize(height))
    startY.current = null
    setDrag(0)
  }

  const handleClick = () => {
    if (!dragged.current) setSheet(size === 'full' ? 'half' : 'full')
    dragged.current = false
  }

  return (
    <main
      style={{ '--sheet-height': `${height}dvh` }}
      className={clsx(
        'pointer-events-auto absolute inset-x-0 bottom-0 z-10 flex h-(--sheet-height) flex-col rounded-t-3xl bg-card text-card-foreground shadow-panel md:inset-x-auto md:top-6 md:bottom-auto md:left-6 md:h-auto md:max-h-[calc(100%-3rem)] md:w-102 md:overflow-hidden md:rounded-3xl',
        drag === 0 && 'transition-[height] duration-500 ease-spring',
      )}
    >
      <button
        type="button"
        aria-label={size === 'full' ? 'Reducir la ficha' : 'Ampliar la ficha'}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onClick={handleClick}
        className="grid h-7 w-full shrink-0 touch-none place-items-center md:hidden"
      >
        <span className="h-1 w-9 rounded-full bg-input" />
      </button>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 md:px-6 md:pt-6">
        {children}
      </div>
    </main>
  )
}

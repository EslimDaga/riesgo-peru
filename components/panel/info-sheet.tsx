'use client'

import { clsx } from 'cn/lite'
import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { useMapStore, type SheetSize } from '@/lib/map-store'

export const PEEK_REST = '7.5rem'
export const SHEET_HEIGHTS: Record<SheetSize, number> = { peek: 19, half: 52, full: 86 }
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
      data-size={size}
      style={{ '--sheet-height': `${height}dvh` }}
      className={clsx(
        'group/sheet absolute inset-x-2.5 bottom-[max(0.625rem,env(safe-area-inset-bottom))] z-10 flex h-(--sheet-height) flex-col max-h-[calc(100%-var(--top-chrome)-1.25rem)] [interpolate-size:allow-keywords] rounded-3xl bg-card text-card-foreground shadow-panel md:inset-x-auto md:top-21 md:bottom-auto md:left-6 md:h-auto md:max-h-[calc(100%-6.75rem)] lg:max-h-[calc(100%-8.25rem-var(--legend-rest,0px))] md:w-102 md:overflow-hidden xl:left-10',
        drag === 0 && 'transition-[height] duration-500 ease-spring',
        drag === 0 && size === 'peek' && 'max-md:h-auto',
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
        className="relative grid h-6 w-full shrink-0 touch-none place-items-center after:absolute after:inset-x-0 after:-top-4 after:h-11 md:hidden"
      >
        <span className="h-1 w-10 rounded-full bg-input" />
      </button>
      {children}
    </main>
  )
}

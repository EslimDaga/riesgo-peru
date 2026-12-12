import { useEffect, useState, type RefObject } from 'react'
import type { MapRef } from 'react-map-gl/maplibre'
import { traceGradient } from '@/lib/focus'
import { FOCUS_HALO_OPACITY, FOCUS_MASK_OPACITY, focusColor } from '@/lib/map-style'
import type { Theme } from '@/lib/theme'

type RevealOptions = { code: string | null; theme: Theme; enabled: boolean; animate: boolean }

const TRACE_MS = 1100
const GLOW_MS = 1900
const GLOW_PEAK = 0.85

const easeOut = (progress: number) => 1 - (1 - progress) ** 3

const glowAt = (progress: number) =>
  FOCUS_HALO_OPACITY * progress + (GLOW_PEAK - FOCUS_HALO_OPACITY) * Math.sin(progress * Math.PI)

const paintFrame = (map: MapRef, theme: Theme, elapsed: number) => {
  const target = map.getMap()
  if (!target.getLayer('focus-line')) return
  const trace = easeOut(Math.min(1, elapsed / TRACE_MS))
  target.setPaintProperty('focus-line', 'line-gradient', traceGradient(focusColor(theme), trace))
  target.setPaintProperty('focus-mask', 'fill-opacity', FOCUS_MASK_OPACITY * trace)
  target.setPaintProperty('focus-halo', 'line-opacity', glowAt(Math.min(1, elapsed / GLOW_MS)))
}

export const useOutlineReveal = (
  mapRef: RefObject<MapRef | null>,
  { code, theme, enabled, animate }: RevealOptions,
) => {
  const [revealedCode, setRevealedCode] = useState<string | null>(null)
  const revealed = code !== null && (revealedCode === code || !animate)

  useEffect(() => {
    const map = mapRef.current
    if (!map || !enabled || !code || revealed) return
    const startedAt = performance.now()
    let frame = requestAnimationFrame(function draw(now) {
      const elapsed = Math.max(0, now - startedAt)
      paintFrame(map, theme, elapsed)
      if (elapsed < GLOW_MS) frame = requestAnimationFrame(draw)
      else setRevealedCode(code)
    })
    return () => cancelAnimationFrame(frame)
  }, [mapRef, enabled, code, theme, revealed])

  return revealed
}

import { CRITICAL_COLOR, MARKER_COLORS } from './marker-colors'
import type { Theme } from './theme'

type Painter = (context: OffscreenCanvasRenderingContext2D, theme: Theme) => void

const PIXEL_RATIO = 2
const BADGE_SIZE = 26
const VOLCANO_SIZE = 30
const CRITICAL_SIZE = 24
const HATCH_SIZE = 8

const CARD = { light: '#FFFFFF', dark: '#181B1D' }
const HATCH = { light: '#6B6455', dark: '#8F979B' }
const GLYPHS = {
  'river-points': [
    'M2 6c.6.5 1.200 1 2.500 1C7 7 7 5 9.500 5c2.600 0 2.400 2 5 2 2.500 0 2.500-2 5-2 1.300 0 1.900.5 2.500 1',
    'M2 12c.6.5 1.200 1 2.500 1 2.500 0 2.500-2 5-2 2.600 0 2.400 2 5 2 2.500 0 2.500-2 5-2 1.300 0 1.900.5 2.500 1',
    'M2 18c.6.5 1.200 1 2.500 1 2.500 0 2.500-2 5-2 2.600 0 2.400 2 5 2 2.500 0 2.500-2 5-2 1.300 0 1.900.5 2.500 1',
  ],
  'landslide-records': ['m3 5 18 14H3Z', 'M15 6h.01', 'M19 10h.01'],
}

const paintBadge =
  (glyph: keyof typeof GLYPHS): Painter =>
  (context, theme) => {
    context.beginPath()
    context.arc(BADGE_SIZE / 2, BADGE_SIZE / 2, BADGE_SIZE / 2 - 1.5, 0, Math.PI * 2)
    context.fillStyle = MARKER_COLORS[glyph][theme]
    context.fill()
    context.strokeStyle = CARD[theme]
    context.lineWidth = 2
    context.stroke()
    context.translate(6, 6)
    context.scale(14 / 24, 14 / 24)
    context.lineWidth = 2.5
    context.lineCap = 'round'
    context.lineJoin = 'round'
    GLYPHS[glyph].forEach((path) => context.stroke(new Path2D(path)))
  }

const paintVolcano =
  (layer: 'active-volcanoes' | 'potential-volcanoes'): Painter =>
  (context, theme) => {
    context.lineJoin = 'round'
    context.lineWidth = 2
    context.strokeStyle = CARD[theme]
    context.fillStyle = MARKER_COLORS[layer][theme]
    const cone = new Path2D('M3 25 11 10q4 3 8 0l8 15Z')
    context.stroke(cone)
    context.fill(cone)
    if (layer === 'potential-volcanoes') return
    const smoke = new Path2D('M15 7V3M10.500 6.500 9 4M19.500 6.500 21 4')
    context.lineCap = 'round'
    context.lineWidth = 4
    context.stroke(smoke)
    context.lineWidth = 2
    context.strokeStyle = MARKER_COLORS[layer][theme]
    context.stroke(smoke)
  }

const paintCritical: Painter = (context, theme) => {
  const sign = new Path2D('M12 4 21 20H3Z')
  context.lineJoin = 'round'
  context.lineWidth = 5
  context.strokeStyle = CARD[theme]
  context.stroke(sign)
  context.lineWidth = 2
  context.strokeStyle = CRITICAL_COLOR[theme]
  context.fillStyle = CRITICAL_COLOR[theme]
  context.stroke(sign)
  context.fill(sign)
  context.lineCap = 'round'
  context.lineWidth = 2.2
  context.strokeStyle = CARD[theme]
  context.stroke(new Path2D('M12 10v4M12 17.300v.1'))
}

const paintHatch: Painter = (context, theme) => {
  context.strokeStyle = HATCH[theme]
  context.lineWidth = 1
  context.beginPath()
  for (const offset of [-HATCH_SIZE, 0, HATCH_SIZE]) {
    context.moveTo(offset, HATCH_SIZE)
    context.lineTo(offset + HATCH_SIZE, 0)
  }
  context.stroke()
}

const IMAGES: Record<string, { size: number; paint: Painter }> = {
  'river-points': { size: BADGE_SIZE, paint: paintBadge('river-points') },
  'landslide-records': { size: BADGE_SIZE, paint: paintBadge('landslide-records') },
  'active-volcanoes': { size: VOLCANO_SIZE, paint: paintVolcano('active-volcanoes') },
  'potential-volcanoes': { size: VOLCANO_SIZE, paint: paintVolcano('potential-volcanoes') },
  critical: { size: CRITICAL_SIZE, paint: paintCritical },
  hatch: { size: HATCH_SIZE, paint: paintHatch },
}

export const createMapImage = (id: string) => {
  const theme: Theme = id.endsWith('-dark') ? 'dark' : 'light'
  const image = IMAGES[id.replace(/-(light|dark)$/, '')]
  if (!image) return null
  const pixels = image.size * PIXEL_RATIO
  const context = new OffscreenCanvas(pixels, pixels).getContext('2d')
  if (!context) return null
  context.scale(PIXEL_RATIO, PIXEL_RATIO)
  image.paint(context, theme)
  return { data: context.getImageData(0, 0, pixels, pixels), pixelRatio: PIXEL_RATIO }
}

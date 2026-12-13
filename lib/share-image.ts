import { BRAND_INK } from './brand'
import { levelColor, levelLabel, levelsOf, SCALES, type HazardLevel } from './hazard-levels'
import type { ZonedLayerId } from './layers'
import { formatPercent, levelShares, unmarkedShare, type LevelSummary } from './level-summary'
import type { Theme } from './theme'

export const IMAGE_SIZE = { width: 1080, height: 1350 }
export const MAP_FRAME = { left: 40, top: 200, width: 1000, height: 820 }

export type Meter = { layer: ZonedLayerId; level: HazardLevel }

export type ShareImageContent = {
  title: string
  detail: string
  meter: Meter | null
  breakdown: { layer: ZonedLayerId; summary: LevelSummary } | null
  note: string | null
  source: string
}

type Context = OffscreenCanvasRenderingContext2D

const COLORS = {
  light: {
    surface: '#FFFFFF',
    ink: '#1F2423',
    muted: '#5E6563',
    line: '#E4E5E1',
    off: '#DAD8D2',
    brand: BRAND_INK.light,
  },
  dark: {
    surface: '#181B1D',
    ink: '#F2F1EE',
    muted: '#ABB0B3',
    line: '#33393D',
    off: '#454C51',
    brand: BRAND_INK.dark,
  },
}

const SITE_NAME = 'Riesgo Perú'
const DISCLAIMER = 'Sitio no oficial. No reemplaza una evaluación de riesgo.'
const BRAND_WIDTH = 240
const MARGIN = MAP_FRAME.left
const SUMMARY_TOP = MAP_FRAME.top + MAP_FRAME.height + 36

const setFont = (context: Context, weight: number, size: number) => {
  context.font = `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`
}

const fitFont = (context: Context, text: string, weight: number, size: number, width: number) => {
  setFont(context, weight, size)
  const measured = context.measureText(text).width
  if (measured > width) setFont(context, weight, Math.floor((size * width) / measured))
}

const wrapText = (context: Context, text: string, width: number) =>
  text.split(' ').reduce<string[]>((lines, word) => {
    const line = lines.at(-1)
    const candidate = line ? `${line} ${word}` : word
    if (line && context.measureText(candidate).width > width) return [...lines, word]
    return [...lines.slice(0, -1), candidate]
  }, [])

const fillRounded = (
  context: Context,
  box: readonly [number, number, number, number],
  radius: number,
) => {
  context.beginPath()
  context.roundRect(...box, radius)
  context.fill()
}

const drawMeter = (
  context: Context,
  theme: Theme,
  { layer, level }: Meter,
  [left, top]: readonly [number, number],
  size: number,
) =>
  levelsOf(layer).forEach((bar, index, { length }) => {
    const height = size * (0.35 + (index * 0.65) / (length - 1))
    context.fillStyle = bar <= level ? levelColor(layer, theme, level) : COLORS[theme].off
    fillRounded(
      context,
      [left + (index * size * 1.44) / length, top + size - height, (size * 1.16) / length, height],
      size * 0.08,
    )
  })

const drawHeading = (context: Context, theme: Theme, content: ShareImageContent) => {
  const { ink, muted } = COLORS[theme]
  const left = content.meter ? MARGIN + 104 : MARGIN
  if (content.meter) drawMeter(context, theme, content.meter, [MARGIN, 62], 60)
  context.fillStyle = ink
  fitFont(context, content.title, 700, 62, IMAGE_SIZE.width - left - MARGIN)
  context.fillText(content.title, left, 104)
  context.fillStyle = muted
  fitFont(context, content.detail, 500, 34, IMAGE_SIZE.width - left - MARGIN)
  context.fillText(content.detail, left, 156)
}

export type PinPosition = { x: number; y: number }

const drawPin = (context: Context, theme: Theme, pin: PinPosition) => {
  const { surface, brand } = COLORS[theme]
  const x = MAP_FRAME.left + MAP_FRAME.width * pin.x
  const y = MAP_FRAME.top + MAP_FRAME.height * pin.y
  ;[
    { radius: 32, color: surface },
    { radius: 26, color: brand },
    { radius: 8, color: surface },
  ].forEach(({ radius, color }) => {
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fillStyle = color
    context.fill()
  })
}

const drawMap = (context: Context, theme: Theme, map: ImageBitmap, pin: PinPosition | null) => {
  const { left, top, width, height } = MAP_FRAME
  context.save()
  context.beginPath()
  context.roundRect(left, top, width, height, 32)
  context.clip()
  context.drawImage(map, left, top, width, height)
  if (pin) drawPin(context, theme, pin)
  context.restore()
}

const drawShare = (
  context: Context,
  theme: Theme,
  left: number,
  width: number,
  { share, label }: { share: number; label: string },
) => {
  context.fillStyle = COLORS[theme].ink
  fitFont(context, formatPercent(share), 700, 36, width)
  context.fillText(formatPercent(share), left, SUMMARY_TOP + 82)
  context.fillStyle = COLORS[theme].muted
  fitFont(context, label, 500, 26, width)
  context.fillText(label, left, SUMMARY_TOP + 114)
}

const drawBreakdown = (
  context: Context,
  theme: Theme,
  { layer, summary }: NonNullable<ShareImageContent['breakdown']>,
) => {
  const { off } = COLORS[theme]
  const width = IMAGE_SIZE.width - MARGIN * 2
  const levels = levelShares(summary)
  const unmarked = unmarkedShare(summary)
  const column = width / (levels.length + (unmarked > 0 ? 1 : 0))
  context.save()
  context.beginPath()
  context.roundRect(MARGIN, SUMMARY_TOP, width, 26, 13)
  context.clip()
  context.fillStyle = off
  context.fillRect(MARGIN, SUMMARY_TOP, width, 26)
  levels.reduce((left, { level, share }) => {
    context.fillStyle = levelColor(layer, theme, level)
    context.fillRect(left, SUMMARY_TOP, (width * share) / 100, 26)
    return left + (width * share) / 100
  }, MARGIN)
  context.restore()
  levels.toReversed().forEach(({ level, share }, index) => {
    const left = MARGIN + index * column
    drawMeter(context, theme, { layer, level }, [left, SUMMARY_TOP + 58], 38)
    drawShare(context, theme, left + 66, column - 80, { share, label: levelLabel(layer, level) })
  })
  if (unmarked > 0)
    drawShare(context, theme, MARGIN + levels.length * column, column, {
      share: unmarked,
      label: SCALES[layer].unmarked,
    })
}

const drawNote = (context: Context, theme: Theme, note: string) => {
  context.fillStyle = COLORS[theme].ink
  setFont(context, 500, 32)
  wrapText(context, note, IMAGE_SIZE.width - MARGIN * 2).forEach((line, index) =>
    context.fillText(line, MARGIN, SUMMARY_TOP + 34 + index * 42),
  )
}

const drawFooter = (context: Context, theme: Theme, source: string) => {
  const { line, muted, brand } = COLORS[theme]
  const top = IMAGE_SIZE.height - 128
  context.fillStyle = line
  context.fillRect(MARGIN, top, IMAGE_SIZE.width - MARGIN * 2, 2)
  context.fillStyle = muted
  fitFont(context, source, 500, 23, IMAGE_SIZE.width - MARGIN * 2 - BRAND_WIDTH)
  context.fillText(source, MARGIN, top + 46)
  setFont(context, 500, 23)
  context.fillText(DISCLAIMER, MARGIN, top + 80)
  context.fillStyle = brand
  setFont(context, 700, 34)
  context.textAlign = 'right'
  context.fillText(SITE_NAME, IMAGE_SIZE.width - MARGIN, top + 64)
  context.textAlign = 'left'
}

export const composeShareImage = (
  theme: Theme,
  map: ImageBitmap,
  pin: PinPosition | null,
  content: ShareImageContent,
) => {
  const context = new OffscreenCanvas(IMAGE_SIZE.width, IMAGE_SIZE.height).getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  context.fillStyle = COLORS[theme].surface
  context.fillRect(0, 0, IMAGE_SIZE.width, IMAGE_SIZE.height)
  drawHeading(context, theme, content)
  drawMap(context, theme, map, pin)
  if (content.breakdown) drawBreakdown(context, theme, content.breakdown)
  if (content.note) drawNote(context, theme, content.note)
  drawFooter(context, theme, content.source)
  return context.canvas.convertToBlob({ type: 'image/png' })
}

import { HAZARD_LEVELS, LEVEL_COLORS, levelLabel, SCALES, type HazardLevel } from './hazard-levels'
import type { ZonedHazardId } from './hazards'
import { formatPercent, levelShares, unmarkedShare, type LevelSummary } from './level-summary'
import type { Theme } from './theme'

export const IMAGE_SIZE = { width: 1080, height: 1350 }
export const MAP_FRAME = { left: 40, top: 200, width: 1000, height: 820 }

export type Meter = { hazard: ZonedHazardId; level: HazardLevel }

export type ShareImageContent = {
  title: string
  detail: string
  meter: Meter | null
  breakdown: { hazard: ZonedHazardId; summary: LevelSummary } | null
  note: string | null
  source: string
  hasPin: boolean
}

type Context = OffscreenCanvasRenderingContext2D

const COLORS = {
  light: {
    surface: '#FFFFFF',
    ink: '#1B2322',
    muted: '#5A6461',
    line: '#E4E1D8',
    off: '#DAD8D2',
    brand: '#0B5C63',
  },
  dark: {
    surface: '#181B1D',
    ink: '#F2F1EE',
    muted: '#ABB0B3',
    line: '#33393D',
    off: '#454C51',
    brand: '#7FD3D3',
  },
}

const SITE_NAME = 'Riesgo Perú'
const DISCLAIMER = 'Sitio no oficial. No reemplaza una evaluación de riesgo.'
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
  { hazard, level }: Meter,
  [left, top]: readonly [number, number],
  size: number,
) =>
  HAZARD_LEVELS.forEach((bar, index) => {
    const height = size * (0.35 + index * 0.215)
    context.fillStyle = bar <= level ? LEVEL_COLORS[hazard][theme][level] : COLORS[theme].off
    fillRounded(
      context,
      [left + index * size * 0.36, top + size - height, size * 0.29, height],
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

const drawPin = (context: Context, theme: Theme) => {
  const { surface, brand } = COLORS[theme]
  const x = MAP_FRAME.left + MAP_FRAME.width / 2
  const y = MAP_FRAME.top + MAP_FRAME.height / 2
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

const drawMap = (context: Context, theme: Theme, map: ImageBitmap, hasPin: boolean) => {
  const { left, top, width, height } = MAP_FRAME
  context.save()
  context.beginPath()
  context.roundRect(left, top, width, height, 32)
  context.clip()
  context.drawImage(map, left, top, width, height)
  context.restore()
  if (hasPin) drawPin(context, theme)
}

const drawShare = (
  context: Context,
  theme: Theme,
  left: number,
  width: number,
  { share, label }: { share: number; label: string },
) => {
  context.fillStyle = COLORS[theme].ink
  setFont(context, 700, 36)
  context.fillText(formatPercent(share), left, SUMMARY_TOP + 82)
  context.fillStyle = COLORS[theme].muted
  fitFont(context, label, 500, 26, width)
  context.fillText(label, left, SUMMARY_TOP + 114)
}

const drawBreakdown = (
  context: Context,
  theme: Theme,
  { hazard, summary }: NonNullable<ShareImageContent['breakdown']>,
) => {
  const { off } = COLORS[theme]
  const width = IMAGE_SIZE.width - MARGIN * 2
  const levels = levelShares(summary)
  const column = width / (levels.length + 1)
  context.save()
  context.beginPath()
  context.roundRect(MARGIN, SUMMARY_TOP, width, 26, 13)
  context.clip()
  context.fillStyle = off
  context.fillRect(MARGIN, SUMMARY_TOP, width, 26)
  levels.reduce((left, { level, share }) => {
    context.fillStyle = LEVEL_COLORS[hazard][theme][level]
    context.fillRect(left, SUMMARY_TOP, (width * share) / 100, 26)
    return left + (width * share) / 100
  }, MARGIN)
  context.restore()
  levels.toReversed().forEach(({ level, share }, index) => {
    const left = MARGIN + index * column
    drawMeter(context, theme, { hazard, level }, [left, SUMMARY_TOP + 58], 38)
    drawShare(context, theme, left + 66, column - 80, { share, label: levelLabel(hazard, level) })
  })
  const unmarkedLeft = MARGIN + levels.length * column
  drawShare(context, theme, unmarkedLeft, column, {
    share: unmarkedShare(summary),
    label: SCALES[hazard].unmarked,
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
  setFont(context, 500, 23)
  context.fillText(source, MARGIN, top + 46)
  context.fillText(DISCLAIMER, MARGIN, top + 80)
  context.fillStyle = brand
  setFont(context, 700, 34)
  context.textAlign = 'right'
  context.fillText(SITE_NAME, IMAGE_SIZE.width - MARGIN, top + 64)
  context.textAlign = 'left'
}

export const composeShareImage = (theme: Theme, map: ImageBitmap, content: ShareImageContent) => {
  const context = new OffscreenCanvas(IMAGE_SIZE.width, IMAGE_SIZE.height).getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  context.fillStyle = COLORS[theme].surface
  context.fillRect(0, 0, IMAGE_SIZE.width, IMAGE_SIZE.height)
  drawHeading(context, theme, content)
  drawMap(context, theme, map, content.hasPin)
  if (content.breakdown) drawBreakdown(context, theme, content.breakdown)
  if (content.note) drawNote(context, theme, content.note)
  drawFooter(context, theme, content.source)
  return context.canvas.convertToBlob({ type: 'image/png' })
}

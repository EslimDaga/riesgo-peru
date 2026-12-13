import { BRAND_INK } from './brand'
import { levelColor, levelLabel, levelsOf, SCALES, type HazardLevel } from './hazard-levels'
import type { ZonedLayerId } from './layers'
import { formatPercent, levelShares, unmarkedWithData, type LevelSummary } from './level-summary'
import type { Snapshot } from './map-snapshot'
import type { Theme } from './theme'

export const IMAGE_SIZE = { width: 1080, height: 1350 }
export const MAP_FRAME = { left: 40, top: 200, width: 1000, height: 820 }

export type Meter = { layer: ZonedLayerId; level: HazardLevel }

export type ShareImageContent = {
  title: string
  detail: string
  meter: Meter | null
  breakdown: { layer: ZonedLayerId; summary: LevelSummary; missing: number } | null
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
const SOIL_COLORS_NOTE = 'Los colores del mapa muestran el tipo de suelo.'
const BRAND_WIDTH = 240
const MARGIN = MAP_FRAME.left
const LOGO = { width: 176, height: 46, inset: 18 }
const SUMMARY_TOP = MAP_FRAME.top + MAP_FRAME.height + 36

const NOTE_SIZES = [32, 29, 26, 23]
const SMALLEST_NOTE = 20
const EMPTY_LABEL_SIZE = 22
const NOTE_HEIGHT = 156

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

type PinPosition = NonNullable<Snapshot['pin']>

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

const drawLogo = (context: Context, logo: Snapshot['logo']) => {
  const { left, top, height } = MAP_FRAME
  const bottom = top + height - LOGO.inset
  context.drawImage(logo, left + LOGO.inset, bottom - LOGO.height, LOGO.width, LOGO.height)
}

type MapPicture = Pick<Snapshot, 'image' | 'logo' | 'pin' | 'showsSoils'>

const drawMap = (context: Context, theme: Theme, { image, logo, pin }: MapPicture) => {
  const { left, top, width, height } = MAP_FRAME
  context.save()
  context.beginPath()
  context.roundRect(left, top, width, height, 32)
  context.clip()
  context.drawImage(image, left, top, width, height)
  drawLogo(context, logo)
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

const drawEmptyShare = (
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
  setFont(context, 500, EMPTY_LABEL_SIZE)
  wrapText(context, label, width).forEach((line, index) =>
    context.fillText(line, left, SUMMARY_TOP + 112 + index * EMPTY_LABEL_SIZE * 1.15),
  )
}

const drawBreakdown = (
  context: Context,
  theme: Theme,
  { layer, summary, missing }: NonNullable<ShareImageContent['breakdown']>,
) => {
  const { off } = COLORS[theme]
  const width = IMAGE_SIZE.width - MARGIN * 2
  const levels = levelShares(summary)
  const empty = [
    { share: unmarkedWithData(summary, missing), label: SCALES[layer].unmarked },
    { share: missing, label: 'Sin datos' },
  ].filter(({ share }) => share > 0)
  const column = width / (levels.length + empty.length)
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
  empty.forEach((part, index) =>
    drawEmptyShare(context, theme, MARGIN + (levels.length + index) * column, column - 14, part),
  )
}

const fitNote = (context: Context, note: string) => {
  const wrap = (size: number) => {
    setFont(context, 500, size)
    return {
      lines: wrapText(context, note, IMAGE_SIZE.width - MARGIN * 2),
      lineHeight: size * 1.3,
    }
  }
  const size = NOTE_SIZES.find((candidate) => {
    const { lines, lineHeight } = wrap(candidate)
    return lines.length * lineHeight <= NOTE_HEIGHT
  })
  return wrap(size ?? SMALLEST_NOTE)
}

const drawNote = (context: Context, theme: Theme, note: string) => {
  context.fillStyle = COLORS[theme].ink
  const { lines, lineHeight } = fitNote(context, note)
  lines.forEach((line, index) =>
    context.fillText(line, MARGIN, SUMMARY_TOP + lineHeight * (index + 0.8)),
  )
}

const drawSoilNote = (context: Context, theme: Theme) => {
  context.fillStyle = COLORS[theme].muted
  setFont(context, 500, 23)
  context.fillText(SOIL_COLORS_NOTE, MARGIN, SUMMARY_TOP + 150)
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

export const composeShareImage = (theme: Theme, map: MapPicture, content: ShareImageContent) => {
  const context = new OffscreenCanvas(IMAGE_SIZE.width, IMAGE_SIZE.height).getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  context.fillStyle = COLORS[theme].surface
  context.fillRect(0, 0, IMAGE_SIZE.width, IMAGE_SIZE.height)
  drawHeading(context, theme, content)
  drawMap(context, theme, map)
  if (content.breakdown) drawBreakdown(context, theme, content.breakdown)
  if (content.note)
    drawNote(context, theme, map.showsSoils ? `${content.note} ${SOIL_COLORS_NOTE}` : content.note)
  else if (map.showsSoils) drawSoilNote(context, theme)
  drawFooter(context, theme, content.source)
  return context.canvas.convertToBlob({ type: 'image/png' })
}

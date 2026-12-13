'use client'

import {
  Copy01Icon,
  CropIcon,
  Download04Icon,
  MinusSignIcon,
  PlusSignIcon,
  Share08Icon,
} from '@hugeicons/core-free-icons'
import { clsx } from 'cn/lite'
import type { Map as MapboxMap } from 'mapbox-gl'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Modal } from '@/components/ui/modal'
import { useShareImage, type ShareImage } from '@/hooks/use-share-image'
import type { SnapshotFrame } from '@/lib/map-snapshot'
import { useMapStore } from '@/lib/map-store'
import { IMAGE_SIZE, MAP_FRAME } from '@/lib/share-image'

const MapEditor = dynamic(() => import('./map-editor').then((module) => module.MapEditor), {
  ssr: false,
})

const toPercent = (part: number, whole: number) => `${(part / whole) * 100}%`

const MAP_AREA = {
  left: toPercent(MAP_FRAME.left, IMAGE_SIZE.width),
  top: toPercent(MAP_FRAME.top, IMAGE_SIZE.height),
  width: toPercent(MAP_FRAME.width, IMAGE_SIZE.width),
  height: toPercent(MAP_FRAME.height, IMAGE_SIZE.height),
}

const canShareFile = (file: File) =>
  matchMedia('(pointer: coarse)').matches && Boolean(navigator.canShare?.({ files: [file] }))

const isCancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'

const ImageActions = ({ file, url, title }: ShareImage) => {
  const [message, setMessage] = useState('')

  const share = async () => {
    try {
      await navigator.share({ files: [file], title, url: window.location.href })
    } catch (error) {
      if (!isCancelled(error)) setMessage('No se pudo compartir. Descarga la imagen.')
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ [file.type]: file })])
      setMessage('Imagen copiada. Pégala en tu chat.')
    } catch {
      setMessage('No se pudo copiar. Descarga la imagen.')
    }
  }

  return (
    <>
      <div className="flex gap-2">
        {canShareFile(file) ? (
          <Button size="compact" onClick={() => void share()} className="flex-1">
            <Icon icon={Share08Icon} size={19} />
            Compartir
          </Button>
        ) : (
          <Button size="compact" onClick={() => void copy()} className="flex-1">
            <Icon icon={Copy01Icon} size={19} />
            Copiar imagen
          </Button>
        )}
        <Button asChild variant="tertiary" size="compact" className="flex-1">
          <a href={url} download={file.name}>
            <Icon icon={Download04Icon} size={19} />
            Descargar
          </a>
        </Button>
      </div>
      <p role="status" className="mt-3 text-center text-sm text-muted-foreground empty:hidden">
        {message}
      </p>
    </>
  )
}

type ZoomButtonProps = {
  label: string
  icon: ComponentProps<typeof Icon>['icon']
  onPress: () => void
}

const ZoomButton = ({ label, icon, onPress }: ZoomButtonProps) => (
  <button
    type="button"
    aria-label={label}
    onClick={onPress}
    className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary transition-[scale,background-color] duration-200 ease-spring hover:bg-border active:scale-90"
  >
    <Icon icon={icon} size={19} strokeWidth={2} />
  </button>
)

export const ImageDialog = () => {
  const setSharingImage = useMapStore((state) => state.setSharingImage)
  const [frame, setFrame] = useState<SnapshotFrame | null>(null)
  const [editing, setEditing] = useState(false)
  const editorRef = useRef<MapboxMap | null>(null)
  const { data, isError, isPlaceholderData, refetch, style, pin } = useShareImage(frame)
  const url = data?.url
  const building = !data || isPlaceholderData

  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url])

  const applyEdit = async () => {
    const map = editorRef.current
    if (!map) return
    const { boxOf } = await import('@/lib/map-snapshot')
    setFrame({ kind: 'exact', box: boxOf(map) })
    setEditing(false)
  }

  const resetFrame = () => {
    setFrame(null)
    setEditing(false)
  }

  return (
    <Modal
      title={editing ? 'Ajustar el mapa' : 'Compartir imagen'}
      onClose={() => setSharingImage(false)}
    >
      <div className="pb-4">
        <div className="relative mx-auto aspect-4/5 max-h-[60dvh] overflow-hidden max-md:max-h-[calc(88dvh-13.5rem-env(safe-area-inset-bottom))] rounded-2xl border bg-secondary">
          {data && (
            <Image
              src={data.url}
              alt={`Imagen para compartir: ${data.title}`}
              width={IMAGE_SIZE.width}
              height={IMAGE_SIZE.height}
              unoptimized
              className={clsx(
                'size-full animate-rise object-contain transition-opacity duration-300',
                isPlaceholderData && !editing && 'opacity-50',
              )}
            />
          )}
          {data && editing && (
            <MapEditor
              mapRef={editorRef}
              box={data.box}
              pin={pin}
              mapStyle={style}
              area={MAP_AREA}
            />
          )}
          {building && !isError && !editing && (
            <p
              role="status"
              className="absolute inset-0 grid animate-pulse place-items-center text-sm font-medium"
            >
              Armando la imagen
            </p>
          )}
          {isError && (
            <div
              role="alert"
              className="absolute inset-0 grid place-content-center gap-3 bg-secondary text-center"
            >
              <p>No se pudo armar la imagen.</p>
              <Button variant="secondary" onClick={() => void refetch()}>
                Reintentar
              </Button>
            </div>
          )}
        </div>
        {data && editing && (
          <div className="mt-4">
            <p className="text-center text-sm text-muted-foreground">
              Arrastra el mapa para moverlo y acércalo o aléjalo.
            </p>
            <div className="mt-3 flex justify-center gap-2.5">
              <ZoomButton
                label="Alejar la imagen"
                icon={MinusSignIcon}
                onPress={() => editorRef.current?.zoomOut()}
              />
              <ZoomButton
                label="Acercar la imagen"
                icon={PlusSignIcon}
                onPress={() => editorRef.current?.zoomIn()}
              />
            </div>
            <div className="mt-3 flex gap-2.5">
              <Button variant="tertiary" onClick={() => setEditing(false)} className="flex-1">
                Cancelar
              </Button>
              <Button onClick={() => void applyEdit()} className="flex-1">
                Usar encuadre
              </Button>
            </div>
          </div>
        )}
        {data && !editing && (
          <div className="mt-4">
            <div className="mb-2.5 flex gap-2.5">
              <Button
                variant="tertiary"
                disabled={building}
                onClick={() => setEditing(true)}
                className="flex-1"
              >
                <Icon icon={CropIcon} size={19} />
                Ajustar el mapa
              </Button>
              {frame && (
                <Button variant="tertiary" disabled={building} onClick={resetFrame}>
                  Restablecer
                </Button>
              )}
            </div>
            {!building && <ImageActions {...data} />}
          </div>
        )}
      </div>
    </Modal>
  )
}

'use client'

import { Cancel01Icon, Copy01Icon, Download04Icon, Share08Icon } from '@hugeicons/core-free-icons'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useShareImage, type ShareImage } from '@/hooks/use-share-image'
import { useMapStore } from '@/lib/map-store'
import { IMAGE_SIZE } from '@/lib/share-image'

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
    <div className="mt-4">
      <div className="flex flex-wrap gap-2.5">
        {canShareFile(file) ? (
          <Button onClick={() => void share()} className="flex-1">
            <Icon icon={Share08Icon} size={19} />
            Compartir
          </Button>
        ) : (
          <Button onClick={() => void copy()} className="flex-1">
            <Icon icon={Copy01Icon} size={19} />
            Copiar imagen
          </Button>
        )}
        <Button asChild variant="tertiary" className="flex-1">
          <a href={url} download={file.name}>
            <Icon icon={Download04Icon} size={19} />
            Descargar
          </a>
        </Button>
      </div>
      <p role="status" className="mt-3 text-center text-sm text-muted-foreground empty:hidden">
        {message}
      </p>
    </div>
  )
}

export const ImageDialog = () => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const setSharingImage = useMapStore((state) => state.setSharingImage)
  const { data, isError, refetch } = useShareImage()
  const url = data?.url

  useEffect(() => dialogRef.current?.showModal(), [])
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="image-dialog-title"
      onClose={() => setSharingImage(false)}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      className="m-auto max-h-[94dvh] w-[min(27rem,calc(100vw-1.5rem))] animate-pop flex-col overflow-hidden rounded-3xl bg-card text-card-foreground shadow-panel open:flex backdrop:bg-black/50 backdrop:transition-opacity backdrop:duration-300 backdrop:starting:opacity-0"
    >
      <div className="flex shrink-0 items-center justify-between px-5 pt-4 pb-2">
        <h2 id="image-dialog-title" className="text-[22px] font-semibold">
          Compartir imagen
        </h2>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={() => dialogRef.current?.close()}
          className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-secondary"
        >
          <Icon icon={Cancel01Icon} size={20} />
        </button>
      </div>
      <ScrollArea className="[--scroll-inset:1.25rem]">
        <div className="pb-4">
          <div className="mx-auto aspect-4/5 max-h-[64dvh] overflow-hidden rounded-2xl border bg-secondary">
            {data && (
              <Image
                src={data.url}
                alt={`Imagen para compartir: ${data.title}`}
                width={IMAGE_SIZE.width}
                height={IMAGE_SIZE.height}
                unoptimized
                className="size-full animate-rise object-contain"
              />
            )}
            {!data && !isError && (
              <p role="status" className="grid size-full animate-pulse place-items-center text-sm">
                Armando la imagen
              </p>
            )}
            {isError && (
              <div role="alert" className="grid size-full place-content-center gap-3 text-center">
                <p>No se pudo armar la imagen.</p>
                <Button variant="secondary" onClick={() => void refetch()}>
                  Reintentar
                </Button>
              </div>
            )}
          </div>
          {data && <ImageActions {...data} />}
        </div>
      </ScrollArea>
    </dialog>
  )
}

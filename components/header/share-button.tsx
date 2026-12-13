'use client'

import { Share08Icon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'
import { Icon } from '@/components/ui/icon'
import { ICON_BUTTON } from './icon-button'

const isCancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'

const shareLink = async (url: string): Promise<'shared' | 'copied'> => {
  if (matchMedia('(pointer: coarse)').matches && 'share' in navigator) {
    await navigator.share({ title: document.title, url })
    return 'shared'
  }
  await navigator.clipboard.writeText(url)
  return 'copied'
}

export const ShareButton = ({ onShare }: { onShare?: () => void }) => {
  const handleClick = async () => {
    onShare?.()
    try {
      if ((await shareLink(window.location.href)) === 'copied')
        toast.success('Enlace copiado', {
          description: 'Pégalo donde quieras compartir este mapa.',
        })
    } catch (error) {
      if (!isCancelled(error))
        toast.error('No se pudo copiar el enlace', {
          description: 'Cópialo desde la barra de direcciones.',
        })
    }
  }

  return (
    <button
      type="button"
      aria-label="Compartir este mapa"
      onClick={() => void handleClick()}
      className={ICON_BUTTON}
    >
      <Icon icon={Share08Icon} size={21} />
    </button>
  )
}

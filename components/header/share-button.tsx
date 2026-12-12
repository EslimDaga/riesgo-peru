'use client'

import { Share08Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { useState } from 'react'
import { Icon } from '@/components/ui/icon'

const FEEDBACK_MS = 2000

const isCancelled = (error: unknown) => error instanceof DOMException && error.name === 'AbortError'

const shareLink = async (url: string): Promise<'shared' | 'copied'> => {
  if (matchMedia('(pointer: coarse)').matches && 'share' in navigator) {
    await navigator.share({ title: document.title, url })
    return 'shared'
  }
  await navigator.clipboard.writeText(url)
  return 'copied'
}

export const ShareButton = () => {
  const [message, setMessage] = useState('')

  const handleClick = async () => {
    try {
      if ((await shareLink(window.location.href)) === 'shared') return
      setMessage('Enlace copiado')
    } catch (error) {
      if (isCancelled(error)) return
      setMessage('No se pudo copiar')
    }
    setTimeout(() => setMessage(''), FEEDBACK_MS)
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Compartir este mapa"
        onClick={handleClick}
        className="grid size-11 place-items-center rounded-full bg-secondary transition-[scale,background-color] duration-200 ease-spring hover:bg-border active:scale-90"
      >
        {message === 'Enlace copiado' ? (
          <Icon icon={Tick02Icon} size={19} className="animate-pop" />
        ) : (
          <Icon icon={Share08Icon} size={19} />
        )}
      </button>
      <span
        role="status"
        className="pointer-events-none absolute top-full right-0 z-30 mt-2 rounded-lg bg-foreground px-3 py-1.5 text-sm whitespace-nowrap text-card empty:hidden"
      >
        {message}
      </span>
    </div>
  )
}

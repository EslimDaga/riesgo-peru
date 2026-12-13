'use client'

import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './icon'
import { ScrollArea } from './scroll-area'

type ModalProps = { title: string; onClose: () => void; children: ReactNode }

export const Modal = ({ title, onClose, children }: ModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => dialogRef.current?.showModal(), [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      className="m-auto max-h-[94dvh] w-[min(27rem,calc(100vw-1.5rem))] animate-pop flex-col overflow-hidden rounded-3xl bg-card text-card-foreground shadow-panel open:flex backdrop:bg-black/50 backdrop:transition-opacity backdrop:duration-300 backdrop:starting:opacity-0 max-md:mb-0 max-md:max-h-[88dvh] max-md:w-full max-md:max-w-full max-md:animate-sheet max-md:rounded-b-none max-md:pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 pb-2">
        <h2 id={titleId} className="text-[22px] leading-7 font-semibold text-balance">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={() => dialogRef.current?.close()}
          className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:bg-secondary"
        >
          <Icon icon={Cancel01Icon} size={20} />
        </button>
      </div>
      <ScrollArea className="[--scroll-inset:1.25rem]">{children}</ScrollArea>
    </dialog>
  )
}

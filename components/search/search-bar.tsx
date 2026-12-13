'use client'

import { ArrowLeft02Icon, Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { useEffect, useId, useRef, type KeyboardEvent } from 'react'
import { Icon } from '@/components/ui/icon'
import { useSearch } from '@/hooks/use-search'
import { MAX_ADDRESS_LENGTH } from '@/lib/address-query'
import { useMapStore } from '@/lib/map-store'
import type { SearchOption } from '@/lib/search-options'
import { SearchResults } from './search-results'

const ARROW_STEPS: Record<string, 1 | -1> = { ArrowDown: 1, ArrowUp: -1 }

export const SearchBar = () => {
  const resultsId = useId()
  const rootRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const search = useSearch()
  const clearSelection = useMapStore((state) => state.clearSelection)
  const { open, text, active, close } = search

  useEffect(() => {
    if (!open) return
    const closeOutside = ({ target }: PointerEvent) => {
      if (target instanceof Node && !rootRef.current?.contains(target)) close()
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open, close])

  const leave = () => {
    close()
    inputRef.current?.blur()
  }

  const leaveWhen = async (done: Promise<boolean>) => {
    if (await done) leave()
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') return leave()
    const step = ARROW_STEPS[event.key]
    if (!step) return
    event.preventDefault()
    const next = search.move(step)
    document.getElementById(`${resultsId}-${next}`)?.scrollIntoView({ block: 'nearest' })
  }

  const clear = () => {
    if (!open) return clearSelection()
    search.type('')
    inputRef.current?.focus()
  }

  return (
    <search
      ref={rootRef}
      data-open={open || undefined}
      onBlur={({ relatedTarget }) => {
        if (relatedTarget && !rootRef.current?.contains(relatedTarget)) close()
      }}
      className="group/search relative max-md:data-open:fixed max-md:data-open:inset-0 max-md:data-open:z-50 max-md:data-open:flex max-md:data-open:animate-sheet max-md:data-open:flex-col max-md:data-open:bg-popover max-md:data-open:p-3 max-md:data-open:pt-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void leaveWhen(search.submit())
        }}
        className="flex h-14 shrink-0 items-center rounded-full bg-card shadow-float transition-[box-shadow] duration-300 ease-glide hover:shadow-lift group-data-open/search:shadow-lift max-md:group-data-open/search:bg-secondary max-md:group-data-open/search:shadow-none max-md:h-12 max-md:group-data-open/search:h-14"
      >
        <span className="grid size-12 shrink-0 place-items-center max-md:group-data-open/search:hidden md:ml-2">
          <Icon icon={Search01Icon} size={22} />
        </span>
        <button
          type="button"
          aria-label="Cerrar la búsqueda"
          onClick={leave}
          className="hidden size-14 shrink-0 place-items-center rounded-full max-md:group-data-open/search:grid"
        >
          <Icon icon={ArrowLeft02Icon} size={22} />
        </button>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Busca un lugar"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder="Busca tu distrito, calle o dirección"
          maxLength={MAX_ADDRESS_LENGTH}
          aria-expanded={open}
          aria-controls={resultsId}
          aria-activedescendant={open && active >= 0 ? `${resultsId}-${active}` : undefined}
          value={text}
          onFocus={(event) => {
            search.start()
            event.target.select()
          }}
          onClick={search.start}
          onChange={(event) => {
            search.start()
            search.type(event.target.value)
          }}
          onKeyDown={handleKeyDown}
          className="h-full min-w-0 flex-1 rounded-full bg-transparent pr-2 text-base text-ellipsis outline-none placeholder:text-muted-foreground"
        />
        {text && (
          <button
            type="button"
            aria-label="Borrar la búsqueda"
            onClick={clear}
            className="mr-2 grid size-11 shrink-0 animate-pop place-items-center rounded-full"
          >
            <span className="grid size-9 place-items-center rounded-full bg-secondary transition-colors duration-200 hover:bg-border max-md:group-data-open/search:bg-card">
              <Icon icon={Cancel01Icon} size={18} strokeWidth={2} />
            </span>
          </button>
        )}
      </form>
      <SearchResults
        id={resultsId}
        search={search}
        onChoose={(option: SearchOption) => void leaveWhen(search.choose(option))}
      />
    </search>
  )
}

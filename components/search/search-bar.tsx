'use client'

import { ArrowLeft02Icon, Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { useEffect, useId, useRef, type KeyboardEvent } from 'react'
import { Icon } from '@/components/ui/icon'
import { useSearch } from '@/hooks/use-search'
import { MAX_ADDRESS_LENGTH } from '@/lib/address-query'
import type { SearchOption } from '@/lib/search-options'
import { SearchResults } from './search-results'
import { SearchSegments } from './search-segments'

const ARROW_STEPS: Record<string, 1 | -1> = { ArrowDown: 1, ArrowUp: -1 }

export const SearchBar = () => {
  const id = useId()
  const resultsId = `${id}-results`
  const rootRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const search = useSearch()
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
    search.move(step)
  }

  const locate = async () => {
    if (await search.locate()) leave()
    else inputRef.current?.focus()
  }

  const clear = () => {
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
      className="group/search pointer-events-auto relative min-w-0 flex-1 max-md:data-open:fixed max-md:data-open:inset-0 max-md:data-open:z-50 max-md:data-open:flex max-md:data-open:animate-sheet max-md:data-open:flex-col max-md:data-open:bg-popover max-md:data-open:p-3 max-md:data-open:pt-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void leaveWhen(search.submit())
        }}
        className="flex h-14 shrink-0 items-center rounded-full bg-card shadow-float transition-[background-color,box-shadow] duration-300 ease-glide hover:shadow-lift group-data-open/search:bg-track group-data-open/search:shadow-none max-md:group-data-open/search:bg-secondary md:h-16"
      >
        <div className="relative flex h-full min-w-0 flex-1 items-center rounded-full transition-[background-color,box-shadow] duration-300 ease-glide md:group-not-data-open/search:hover:bg-secondary md:group-data-open/search:bg-raised md:group-data-open/search:shadow-lift">
          <span className="grid size-14 shrink-0 place-items-center group-data-open/search:hidden md:hidden">
            <Icon icon={Search01Icon} size={21} />
          </span>
          <button
            type="button"
            aria-label="Cerrar la búsqueda"
            onClick={leave}
            className="hidden size-14 shrink-0 place-items-center rounded-full group-data-open/search:grid md:group-data-open/search:hidden"
          >
            <Icon icon={ArrowLeft02Icon} size={22} />
          </button>
          <div className="relative h-full min-w-0 flex-1">
            <label
              htmlFor={id}
              className="pointer-events-none absolute top-3.5 left-7 text-xs leading-4 font-semibold max-md:sr-only"
            >
              Dónde
            </label>
            <input
              ref={inputRef}
              id={id}
              type="text"
              role="combobox"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder="Distrito, calle o dirección"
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
              className="size-full rounded-full bg-transparent pr-2 text-base text-ellipsis outline-none placeholder:text-muted-foreground md:pt-4 md:pl-7 md:text-[15px]"
            />
          </div>
          {open && text && (
            <button
              type="button"
              aria-label="Borrar la búsqueda"
              onClick={clear}
              className="mr-2 grid size-10 shrink-0 animate-pop place-items-center rounded-full hover:bg-foreground/8"
            >
              <Icon icon={Cancel01Icon} size={17} />
            </button>
          )}
        </div>
        <SearchSegments locationStatus={search.locationStatus} onLocate={() => void locate()} />
        <button
          type="submit"
          aria-label="Buscar"
          className="mr-2 flex h-12 shrink-0 items-center rounded-full bg-linear-to-r from-primary-bright to-primary px-3.5 text-[15px] font-semibold text-primary-foreground transition-[scale,filter] duration-200 ease-spring hover:brightness-110 active:scale-94 max-md:hidden"
        >
          <Icon icon={Search01Icon} size={20} strokeWidth={2.4} />
          <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-400 ease-glide group-data-open/search:grid-cols-[1fr]">
            <span className="overflow-hidden">
              <span className="pr-1 pl-2">Buscar</span>
            </span>
          </span>
        </button>
      </form>
      <SearchResults
        id={resultsId}
        search={search}
        onChoose={(option: SearchOption) => void leaveWhen(search.choose(option))}
      />
    </search>
  )
}

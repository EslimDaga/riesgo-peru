'use client'

import { clsx } from 'cn/lite'
import { Location01Icon, Navigation03Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { Icon } from '@/components/ui/icon'
import { useAddressSearch } from '@/hooks/use-address-search'
import { usePlaceSearch } from '@/hooks/use-place-search'
import { MAX_ADDRESS_LENGTH, type Address } from '@/lib/address-query'
import { loadPlaceProfile } from '@/lib/load-places'
import { useMapStore } from '@/lib/map-store'
import type { Place } from '@/lib/places'

type Option =
  | { kind: 'place'; id: string; name: string; detail: string; place: Place }
  | { kind: 'address'; id: string; name: string; detail: string; address: Address }

type Status = { failed: boolean; searching: boolean; ready: boolean; count: number }

const toPlaceOption = (place: Place): Option => ({
  kind: 'place',
  id: place.code,
  name: place.name,
  detail: place.detail,
  place,
})

const toAddressOption = (address: Address): Option => ({
  kind: 'address',
  id: address.id,
  name: address.name,
  detail: address.detail,
  address,
})

const messageFor = (text: string, { failed, searching, ready, count }: Status) => {
  if (!text.trim()) return null
  if (searching) return 'Buscando direcciones'
  if (failed) return 'No se pudo buscar. Revisa tu conexión.'
  return ready && count === 0 ? 'No encontramos ese lugar. Prueba con tu distrito.' : null
}

export const SearchBox = () => {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [openFailed, setOpenFailed] = useState(false)
  const selectPlace = useMapStore((state) => state.selectPlace)
  const visitPoint = useMapStore((state) => state.visitPoint)
  const places = usePlaceSearch(text, open)
  const addresses = useAddressSearch(text, open)
  const options = [
    ...places.results.map(toPlaceOption),
    ...addresses.addresses.map(toAddressOption),
  ]
  const message = messageFor(text, {
    failed: openFailed || places.isError || addresses.isError,
    searching: addresses.isSearching,
    ready: places.isReady,
    count: options.length,
  })
  const expanded = open && Boolean(text.trim()) && (options.length > 0 || message !== null)

  const openPlace = async ({ code }: Place) => {
    try {
      selectPlace(await loadPlaceProfile(code))
      setOpen(false)
      inputRef.current?.blur()
    } catch {
      setOpenFailed(true)
    }
  }

  const choose = (option: Option | undefined) => {
    if (!option) return
    setText(option.name)
    if (option.kind === 'place') return void openPlace(option.place)
    const { lng, lat, name } = option.address
    visitPoint({ lng, lat }, name)
    setOpen(false)
    inputRef.current?.blur()
  }

  const highlight = (index: number) => {
    setActive(index)
    const option = options[index]
    if (option?.kind === 'place') loadPlaceProfile(option.id).catch(() => undefined)
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') setOpen(false)
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const step = event.key === 'ArrowDown' ? 1 : -1
    highlight((active + step + options.length) % Math.max(options.length, 1))
  }

  return (
    <search className="relative min-w-0 flex-1">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          choose(options[active])
        }}
        className="flex items-center pr-1.5 md:pr-2"
      >
        <div className="relative h-14 min-w-0 flex-1">
          <input
            ref={inputRef}
            id={id}
            type="text"
            role="combobox"
            autoComplete="off"
            enterKeyHint="search"
            placeholder=" "
            maxLength={MAX_ADDRESS_LENGTH}
            aria-expanded={expanded}
            aria-controls={`${id}-results`}
            aria-activedescendant={expanded && options[active] ? `${id}-${active}` : undefined}
            value={text}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onChange={(event) => {
              setText(event.target.value)
              setActive(0)
              setOpen(true)
              setOpenFailed(false)
            }}
            onKeyDown={handleKeyDown}
            className="peer size-full bg-transparent px-4 pt-5 text-base outline-none"
          />
          <label
            htmlFor={id}
            className="pointer-events-none absolute top-2 left-4 origin-left truncate text-xs leading-4 text-muted-foreground transition-[translate,scale] duration-250 ease-glide peer-[:placeholder-shown:not(:focus)]:translate-y-3 peer-[:placeholder-shown:not(:focus)]:scale-133"
          >
            Distrito o dirección
          </label>
        </div>
        <button
          type="submit"
          aria-label="Buscar"
          className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground transition-[scale,opacity] duration-200 ease-spring hover:opacity-90 active:scale-90"
        >
          <Icon icon={Search01Icon} size={19} />
        </button>
      </form>
      <div
        hidden={!expanded}
        className="reveal absolute top-full -right-14 left-0 z-30 mt-2 overflow-hidden rounded-xl bg-popover py-2 text-popover-foreground shadow-panel md:right-0"
      >
        <ul id={`${id}-results`} role="listbox" aria-label="Lugares y direcciones">
          {options.map((option, index) => (
            <li
              key={`${option.kind}-${option.id}`}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(option)}
              onPointerEnter={() => highlight(index)}
              className={clsx(
                'flex min-h-14 animate-rise cursor-pointer items-center gap-4 px-4 py-1.5 transition-colors duration-150',
                index === active && 'bg-secondary',
              )}
            >
              <span className="shrink-0 text-muted-foreground">
                {option.kind === 'place' ? (
                  <Icon icon={Location01Icon} size={22} />
                ) : (
                  <Icon icon={Navigation03Icon} size={20} />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-base leading-5">{option.name}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {option.detail}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p
          role="status"
          className={clsx('px-4 py-2 text-sm text-muted-foreground', !message && 'hidden')}
        >
          {message}
        </p>
      </div>
    </search>
  )
}

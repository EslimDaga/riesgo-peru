'use client'

import { clsx } from 'cn/lite'
import { useEffect, useRef } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { Search } from '@/hooks/use-search'
import type { OptionGroup, SearchOption } from '@/lib/search-options'
import { OptionTile } from './option-tile'

type SearchResultsProps = {
  id: string
  search: Search
  onChoose: (option: SearchOption) => void
}

type OptionRowProps = {
  id: string
  option: SearchOption
  group: OptionGroup['id']
  active: boolean
  onChoose: () => void
  onHighlight: () => void
}

const OptionRow = ({ id, option, group, active, onChoose, onHighlight }: OptionRowProps) => (
  <li
    id={id}
    role="option"
    aria-selected={active}
    onPointerDown={(event) => event.preventDefault()}
    onClick={onChoose}
    onPointerMove={active ? undefined : onHighlight}
    className={clsx(
      'flex min-h-17 cursor-pointer items-center gap-3 rounded-2xl md:gap-4 px-3 py-2 transition-[background-color,scale] duration-150 active:scale-[0.985]',
      active && 'bg-secondary',
    )}
  >
    <OptionTile kind={option.kind} group={group} />
    <span className="min-w-0">
      <span className="block truncate text-[15px] leading-5 font-semibold">{option.name}</span>
      <span className="mt-0.5 line-clamp-3 text-sm text-pretty text-muted-foreground">
        {option.detail}
      </span>
    </span>
  </li>
)

export const SearchResults = ({ id, search, onChoose }: SearchResultsProps) => {
  const { open, text, groups, options, active, message, highlight } = search
  const areaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    areaRef.current?.scrollTo({ top: 0 })
  }, [text])

  return (
    <div
      hidden={!open}
      className="reveal min-h-0 bg-popover text-popover-foreground flex flex-col max-md:flex-1 max-md:pt-3 md:absolute md:inset-x-0 md:top-full md:z-30 md:mt-3 md:max-h-[min(36rem,calc(100dvh-11.5rem))] md:overflow-hidden md:rounded-4xl md:shadow-panel"
    >
      <ScrollArea
        ref={areaRef}
        className="[--scroll-track:1.25rem] max-md:flex-1 md:[--scroll-inset:1.25rem]"
      >
        <div id={id} role="listbox" aria-label="Lugares y direcciones" className="stagger md:pt-4">
          {groups.map((group) => (
            <ul
              key={group.id}
              role="group"
              aria-labelledby={`${id}-${group.id}`}
              className="pb-3 last:pb-0"
            >
              <li
                id={`${id}-${group.id}`}
                role="presentation"
                className="px-3 pt-1 pb-2 text-[13px] font-semibold"
              >
                {group.title}
              </li>
              {group.options.map((option) => {
                const index = options.indexOf(option)
                return (
                  <OptionRow
                    key={option.id}
                    id={`${id}-${index}`}
                    option={option}
                    group={group.id}
                    active={index === active}
                    onChoose={() => onChoose(option)}
                    onHighlight={() => highlight(index)}
                  />
                )
              })}
            </ul>
          ))}
        </div>
        <p role="status" className="px-3 py-2 text-sm text-muted-foreground empty:hidden md:pb-4">
          {message}
        </p>
      </ScrollArea>
    </div>
  )
}

'use client'

import { clsx } from 'cn/lite'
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
    onPointerEnter={onHighlight}
    className={clsx(
      'flex min-h-17 cursor-pointer items-center gap-4 rounded-2xl px-3 py-2 transition-[background-color,scale] duration-150 active:scale-[0.985]',
      active && 'bg-secondary',
    )}
  >
    <OptionTile kind={option.kind} group={group} />
    <span className="min-w-0">
      <span className="block truncate text-[15px] leading-5 font-semibold">{option.name}</span>
      <span className="mt-0.5 block truncate text-sm text-muted-foreground">{option.detail}</span>
    </span>
  </li>
)

export const SearchResults = ({ id, search, onChoose }: SearchResultsProps) => {
  const { open, groups, options, active, message, highlight } = search
  return (
    <div
      hidden={!open}
      className="reveal min-h-0 bg-popover text-popover-foreground max-md:flex-1 max-md:overflow-y-auto max-md:overscroll-contain max-md:pt-3 md:absolute md:top-full md:left-0 md:z-30 md:mt-3 md:max-h-[min(36rem,calc(100dvh-12rem))] md:w-125 md:overflow-y-auto md:rounded-4xl md:p-5 md:shadow-panel"
    >
      <div id={id} role="listbox" aria-label="Lugares y direcciones" className="stagger">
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
      <p role="status" className="px-3 py-2 text-sm text-muted-foreground empty:hidden">
        {message}
      </p>
    </div>
  )
}

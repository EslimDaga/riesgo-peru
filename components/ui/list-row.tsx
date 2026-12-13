import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import type { ReactNode } from 'react'
import { Icon } from './icon'

type ListRowProps = {
  icon: ReactNode
  title: string
  detail: string
  trailing?: ReactNode
  onSelect: () => void
}

export const ListRow = ({ icon, title, detail, trailing, onSelect }: ListRowProps) => (
  <button
    type="button"
    onClick={onSelect}
    className="group flex min-h-16 w-full items-center gap-3 rounded-2xl md:gap-4 px-3 py-2 text-left transition-[background-color,scale] duration-150 hover:bg-secondary active:scale-[0.985]"
  >
    <span className="shrink-0">{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="line-clamp-2 text-[15px] leading-5 font-semibold">{title}</span>
      <span className="mt-0.5 line-clamp-2 text-sm text-pretty text-muted-foreground">
        {detail}
      </span>
    </span>
    {trailing}
    <Icon
      icon={ArrowRight01Icon}
      size={18}
      className="shrink-0 text-muted-foreground transition-transform duration-300 ease-spring group-hover:translate-x-1"
    />
  </button>
)

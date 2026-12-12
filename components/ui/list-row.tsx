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
    className="group flex min-h-16 w-full items-center gap-4 border-b py-3 text-left last:border-b-0"
  >
    <span className="shrink-0">{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="block text-base leading-5">{title}</span>
      <span className="block truncate text-sm text-muted-foreground">{detail}</span>
    </span>
    {trailing}
    <Icon
      icon={ArrowRight01Icon}
      size={18}
      className="shrink-0 text-muted-foreground transition-transform duration-300 ease-spring group-hover:translate-x-1"
    />
  </button>
)

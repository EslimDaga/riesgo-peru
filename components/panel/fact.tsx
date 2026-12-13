import type { IconSvgElement } from '@hugeicons/react'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/icon'

type FactProps = { icon: IconSvgElement; title: string; children: ReactNode }

export const Fact = ({ icon, title, children }: FactProps) => (
  <div className="flex gap-3 pt-4">
    <Icon icon={icon} size={22} className="mt-px shrink-0 text-brand-ink" />
    <div className="min-w-0">
      <p className="text-[15px] leading-5.5 font-semibold">{title}</p>
      <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{children}</p>
    </div>
  </div>
)

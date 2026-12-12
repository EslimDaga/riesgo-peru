import type { IconSvgElement } from '@hugeicons/react'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/icon'

type FactProps = { icon: IconSvgElement; title: string; children: ReactNode }

export const Fact = ({ icon, title, children }: FactProps) => (
  <div className="flex gap-4 border-t py-4">
    <Icon icon={icon} size={24} className="shrink-0" />
    <div className="min-w-0">
      <p className="text-base leading-5.5 font-medium">{title}</p>
      <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{children}</p>
    </div>
  </div>
)

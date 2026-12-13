import { clsx } from 'cn/lite'
import type { ReactNode } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'

type PanelBodyProps = { className?: string; children: ReactNode }

export const PanelBody = ({ className, children }: PanelBodyProps) => (
  <ScrollArea
    className={clsx('[--scroll-inset:1.25rem] max-md:flex-1 md:[--scroll-inset:1.5rem]', className)}
  >
    {children}
  </ScrollArea>
)

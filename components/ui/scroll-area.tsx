import { clsx } from 'cn/lite'
import type { ComponentProps } from 'react'

export const ScrollArea = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={clsx('scroll-area scrollbar-slim', className)} {...props} />
)

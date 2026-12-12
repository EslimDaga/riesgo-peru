import { HugeiconsIcon, type HugeiconsIconProps } from '@hugeicons/react'

export const Icon = ({ size = 20, strokeWidth = 1.7, ...props }: HugeiconsIconProps) => (
  <HugeiconsIcon aria-hidden="true" size={size} strokeWidth={strokeWidth} {...props} />
)

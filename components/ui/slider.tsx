'use client'

import { clsx } from 'cn/lite'
import { Slider as SliderPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

type SliderProps = Omit<ComponentProps<typeof SliderPrimitive.Root>, 'aria-label'> & {
  label: string
}

export const Slider = ({ label, className, ...props }: SliderProps) => (
  <SliderPrimitive.Root
    className={clsx('relative flex h-11 w-full touch-none items-center select-none', className)}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-1 grow overflow-hidden rounded-full bg-border">
      <SliderPrimitive.Range className="absolute h-full bg-foreground" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      aria-label={label}
      className="block size-7 rounded-full border border-input bg-card shadow-float transition-[scale] duration-200 ease-spring hover:scale-108 active:scale-92"
    />
  </SliderPrimitive.Root>
)

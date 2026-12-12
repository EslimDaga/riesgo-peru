'use client'

import { clsx } from 'cn/lite'
import { Tick02Icon } from '@hugeicons/core-free-icons'
import { Switch as SwitchPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { Icon } from './icon'

export const Switch = ({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) => (
  <SwitchPrimitive.Root
    className={clsx(
      'group inline-flex h-8 w-12 shrink-0 items-center rounded-full bg-input p-0.5 transition-colors duration-200 data-[state=checked]:bg-foreground',
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb className="grid size-7 place-items-center rounded-full bg-card transition-[translate,width] duration-300 ease-spring group-active:w-8 data-[state=checked]:translate-x-4 group-active:data-[state=checked]:translate-x-3">
      <Icon
        icon={Tick02Icon}
        size={14}
        strokeWidth={3}
        className="scale-0 transition-transform duration-200 group-data-[state=checked]:scale-100"
      />
    </SwitchPrimitive.Thumb>
  </SwitchPrimitive.Root>
)

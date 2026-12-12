import { clsx } from 'cn/lite'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2.5 rounded-xl text-base font-semibold whitespace-nowrap transition-[scale,background-color,opacity,filter] duration-200 ease-spring active:scale-96 disabled:pointer-events-none disabled:bg-secondary disabled:text-muted-foreground',
  {
    variants: {
      variant: {
        primary:
          'bg-linear-to-r from-primary-bright to-primary text-primary-foreground hover:brightness-110',
        secondary: 'bg-foreground text-card hover:opacity-90',
        tertiary: 'border border-foreground bg-card text-foreground hover:bg-secondary',
      },
      size: {
        lg: 'h-14 px-6',
        md: 'h-12 px-5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }

export const Button = ({ className, variant, size, asChild = false, ...props }: ButtonProps) => {
  const Element = asChild ? Slot.Root : 'button'
  return <Element className={clsx(buttonVariants({ variant, size }), className)} {...props} />
}

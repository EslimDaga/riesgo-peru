import { clsx } from 'cn/lite'
import { BrandMark } from './brand-mark'

type PreloaderProps = { label: string; done?: boolean; className?: string }

export const Preloader = ({ label, done = false, className }: PreloaderProps) => (
  <div
    role={done ? undefined : 'status'}
    inert={done}
    className={clsx(
      'grid place-items-center bg-background transition-opacity duration-500 ease-glide',
      done && 'opacity-0',
      className,
    )}
  >
    <div className="flex flex-col items-center">
      <BrandMark className="preloader-mark h-16 w-auto" />
      <span
        aria-hidden="true"
        className="mt-2 h-1.5 w-9 animate-shadow rounded-full bg-foreground/12"
      />
      <p className="mt-5 text-[15px] font-medium text-muted-foreground">{label}</p>
      <span aria-hidden="true" className="mt-3 h-1 w-28 overflow-hidden rounded-full bg-border">
        <span className="block h-full w-1/2 animate-sweep rounded-full bg-brand-ink" />
      </span>
    </div>
  </div>
)

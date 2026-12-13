import { NewTwitterIcon } from '@hugeicons/core-free-icons'
import { clsx } from 'cn/lite'
import { Icon } from '@/components/ui/icon'

export const AUTHOR = { name: 'Eslim', url: 'https://x.com/eslimdaga' }

export const AuthorCredit = ({ className }: { className?: string }) => (
  <a
    href={AUTHOR.url}
    target="_blank"
    rel="noreferrer"
    aria-label={`Hecho por ${AUTHOR.name}, abrir su perfil de X`}
    className={clsx(
      'group inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm whitespace-nowrap text-muted-foreground transition-colors duration-200 hover:text-foreground',
      className,
    )}
  >
    by:
    <span className="font-semibold text-foreground underline-offset-4 group-hover:underline">
      {AUTHOR.name}
    </span>
    <Icon icon={NewTwitterIcon} size={15} />
  </a>
)

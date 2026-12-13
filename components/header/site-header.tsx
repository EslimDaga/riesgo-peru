import { HelpCircleIcon } from '@hugeicons/core-free-icons'
import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'
import { SearchBar } from '@/components/search/search-bar'
import { Icon } from '@/components/ui/icon'
import { ICON_BUTTON } from './icon-button'
import { LayerNav } from './layer-nav'
import { ShareButton } from './share-button'
import { ThemeToggle } from './theme-toggle'

export const SiteHeader = () => (
  <header className="relative z-20 shrink-0 border-b bg-card pt-[env(safe-area-inset-top)]">
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 pt-3 pb-2 md:h-19 md:gap-x-4 md:px-6 md:py-0 lg:grid-cols-[1fr_auto_1fr] xl:px-10">
      <Link
        href="/"
        prefetch={false}
        aria-label="Riesgo Perú, inicio"
        className="justify-self-start rounded-xl transition-[scale] duration-300 ease-spring hover:scale-106 active:scale-94"
      >
        <BrandMark className="h-11 w-auto" />
      </Link>
      <div className="min-w-0 md:absolute md:top-full md:left-6 md:mt-4 md:w-102 xl:left-10">
        <SearchBar />
      </div>
      <LayerNav />
      <nav aria-label="Principal" className="flex items-center justify-end gap-2 max-lg:hidden">
        <Link href="/sources" prefetch={false} aria-label="Fuentes" className={ICON_BUTTON}>
          <Icon icon={HelpCircleIcon} size={22} />
        </Link>
        <ShareButton />
        <ThemeToggle />
      </nav>
    </div>
  </header>
)

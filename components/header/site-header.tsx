import { HelpCircleIcon } from '@hugeicons/core-free-icons'
import Link from 'next/link'
import { AuthorCredit } from '@/components/author-credit'
import { BrandMark } from '@/components/brand-mark'
import { NAV_FORWARD, SharedBrand } from '@/components/page-transition'
import { SearchBar } from '@/components/search/search-bar'
import { Icon } from '@/components/ui/icon'
import { ICON_BUTTON } from './icon-button'
import { LayerNav } from './layer-nav'
import { ShareButton } from './share-button'
import { ThemeToggle } from './theme-toggle'

export const SiteHeader = () => (
  <header className="relative z-20 shrink-0 border-b bg-card pt-[env(safe-area-inset-top)] max-md:pointer-events-none max-md:absolute max-md:inset-x-0 max-md:top-0 max-md:border-0 max-md:bg-transparent">
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1 px-3 pt-3 md:h-19 md:gap-x-4 md:px-6 md:py-0 lg:grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] xl:px-10">
      <div className="pointer-events-auto flex items-center gap-3 justify-self-start">
        <Link
          href="/"
          prefetch={false}
          aria-label="Riesgo Perú, inicio"
          className="rounded-xl transition-[scale] duration-300 ease-spring hover:scale-106 active:scale-94 max-md:grid max-md:size-12 max-md:place-items-center max-md:rounded-full max-md:bg-card max-md:shadow-float"
        >
          <SharedBrand>
            <BrandMark className="h-8 w-auto md:h-11" />
          </SharedBrand>
        </Link>
        <AuthorCredit className="max-md:hidden" />
      </div>
      <div className="pointer-events-auto min-w-0 md:absolute md:top-full md:left-6 md:mt-4 md:w-102 xl:left-10">
        <SearchBar />
      </div>
      <LayerNav />
      <nav aria-label="Principal" className="flex items-center justify-end gap-2 max-lg:hidden">
        <Link
          href="/sources"
          aria-label="Fuentes"
          transitionTypes={NAV_FORWARD}
          className={ICON_BUTTON}
        >
          <Icon icon={HelpCircleIcon} size={22} />
        </Link>
        <ShareButton />
        <ThemeToggle />
      </nav>
    </div>
  </header>
)

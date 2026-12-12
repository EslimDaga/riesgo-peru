import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'
import { CategoryBar } from './category-bar'
import { LayersButton } from './layers-button'
import { SearchBox } from './search-box'
import { ShareButton } from './share-button'
import { ThemeToggle } from './theme-toggle'

export const SiteHeader = () => (
  <header className="pointer-events-none z-20 flex flex-col gap-2 pt-3 max-md:absolute max-md:inset-x-0 max-md:top-0 md:pointer-events-auto md:relative md:gap-0 md:border-b md:bg-card md:pt-4">
    <div className="flex items-center gap-5 px-4 md:px-8">
      <Link
        href="/"
        prefetch={false}
        className="flex items-center gap-2.5 text-xl font-bold tracking-tight max-md:hidden lg:flex-1"
      >
        <BrandMark className="size-7.5 text-primary" />
        Riesgo Perú
      </Link>
      <div className="pointer-events-auto flex h-14 min-w-0 flex-1 items-center gap-1 rounded-lg bg-card pr-1.5 shadow-float transition-shadow duration-200 focus-within:ring-2 focus-within:ring-foreground md:max-w-130 md:border md:border-input md:pr-0 md:shadow-none">
        <SearchBox />
        <div className="md:hidden">
          <LayersButton />
        </div>
      </div>
      <nav
        aria-label="Principal"
        className="flex items-center justify-end gap-1.5 max-md:hidden lg:flex-1"
      >
        <Link
          href="/sources"
          prefetch={false}
          className="flex h-11 items-center rounded-full px-3 text-sm font-semibold hover:bg-secondary"
        >
          Fuentes
        </Link>
        <ShareButton />
        <ThemeToggle />
      </nav>
    </div>
    <div className="flex items-center justify-between gap-6 md:px-8 md:pt-3">
      <CategoryBar />
      <div className="max-md:hidden">
        <LayersButton />
      </div>
    </div>
  </header>
)

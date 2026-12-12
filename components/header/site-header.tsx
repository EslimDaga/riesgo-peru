import Link from 'next/link'
import { Brand } from '@/components/brand-mark'
import { SearchBar } from '@/components/search/search-bar'
import { CategoryBar } from './category-bar'
import { LayersButton } from './layers-button'
import { ShareButton } from './share-button'
import { ThemeToggle } from './theme-toggle'

export const SiteHeader = () => (
  <header className="pointer-events-none z-20 grid gap-y-3 pt-3 max-md:absolute max-md:inset-x-0 max-md:top-0 md:pointer-events-auto md:relative md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-6 md:gap-y-2.5 md:border-b md:bg-card md:px-6 md:pt-0 md:pb-5 xl:grid-cols-[1fr_auto_1fr] xl:px-8">
    <Link
      href="/"
      prefetch={false}
      aria-label="Riesgo Perú, inicio"
      className="self-center justify-self-start rounded-lg max-md:hidden"
    >
      <Brand compact />
    </Link>
    <CategoryBar />
    <nav aria-label="Principal" className="flex items-center justify-end gap-1 max-md:hidden">
      <Link
        href="/sources"
        prefetch={false}
        className="flex h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors duration-200 hover:bg-secondary max-xl:hidden"
      >
        Fuentes
      </Link>
      <ShareButton />
      <ThemeToggle />
    </nav>
    <div className="flex min-w-0 items-center gap-2 px-4 max-md:order-first md:col-span-3 md:mx-auto md:w-full md:max-w-190 md:px-0">
      <SearchBar />
      <LayersButton />
    </div>
  </header>
)

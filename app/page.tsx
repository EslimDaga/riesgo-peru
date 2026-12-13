import { preconnect } from 'react-dom'
import { AppProviders } from '@/components/app-providers'
import { SiteHeader } from '@/components/header/site-header'
import { MapShell } from '@/components/map-shell'
import { PageTransition } from '@/components/page-transition'
import { REMOTE_DATA_URL } from '@/lib/data-url'
import { readManifest } from '@/lib/server/read-manifest'

export const revalidate = 3600

const STATIC_ORIGINS = ['https://api.mapbox.com', REMOTE_DATA_URL].filter(
  (origin) => origin !== undefined,
)

const HomePage = async () => {
  STATIC_ORIGINS.forEach((origin) => preconnect(origin, { crossOrigin: 'anonymous' }))
  return (
    <AppProviders manifest={await readManifest()}>
      <PageTransition>
        <div data-map-page className="fixed inset-0 flex flex-col overflow-hidden overscroll-none">
          <SiteHeader />
          <MapShell />
        </div>
      </PageTransition>
    </AppProviders>
  )
}

export default HomePage

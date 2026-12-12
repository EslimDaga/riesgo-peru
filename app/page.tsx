import { AppProviders } from '@/components/app-providers'
import { SiteHeader } from '@/components/header/site-header'
import { MapShell } from '@/components/map-shell'
import { readManifest } from '@/lib/server/read-manifest'

export const revalidate = 3600

const HomePage = async () => (
  <AppProviders manifest={await readManifest()}>
    <div className="relative flex h-dvh flex-col overflow-hidden">
      <SiteHeader />
      <MapShell />
    </div>
  </AppProviders>
)

export default HomePage

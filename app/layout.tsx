import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque } from 'next/font/google'
import type { ReactNode } from 'react'
import { PageAnalytics } from '@/components/page-analytics'
import { AppToaster } from '@/components/ui/toaster'
import { THEME_SCRIPT } from '@/lib/theme'
import './globals.css'

const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage' })

const DESCRIPTION =
  'Mira en el mapa los peligros de tu distrito o tu casa: inundación, deslizamientos, sismos, volcanes, heladas y lluvias. Datos públicos del Perú.'

export const metadata: Metadata = {
  title: { default: 'Riesgo Perú: mapa de peligros naturales', template: '%s | Riesgo Perú' },
  description: DESCRIPTION,
  openGraph: { title: 'Riesgo Perú', description: DESCRIPTION, locale: 'es_PE', type: 'website' },
}

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#181b1d' },
  ],
}

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="es-PE" className={`${bricolage.variable} scrollbar-slim`} suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
    </head>
    <body>
      {children}
      <AppToaster />
      <PageAnalytics />
    </body>
  </html>
)

export default RootLayout

type AnalyticsRoutes = {
  scriptSrc: string
  viewEndpoint: string
  eventEndpoint: string
  sessionEndpoint: string
}

const readRoutes = (config: string | undefined): AnalyticsRoutes | null => {
  try {
    return (JSON.parse(config ?? '') as { analytics?: AnalyticsRoutes }).analytics ?? null
  } catch {
    return null
  }
}

export const ANALYTICS_ROUTES = readRoutes(
  process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG,
)

export const ANALYTICS_DIR = ANALYTICS_ROUTES?.scriptSrc.replace(/^\//, '').split('/')[0]

'use client'

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next'
import { ANALYTICS_ROUTES } from '@/lib/analytics-routes'
import { withBasePath } from '@/lib/base-path'

const underBasePath = (route: string) => withBasePath(`/${route.replace(/^\//, '')}`)

const ROUTES = ANALYTICS_ROUTES
  ? {
      scriptSrc: underBasePath(ANALYTICS_ROUTES.scriptSrc),
      viewEndpoint: underBasePath(ANALYTICS_ROUTES.viewEndpoint),
      eventEndpoint: underBasePath(ANALYTICS_ROUTES.eventEndpoint),
      sessionEndpoint: underBasePath(ANALYTICS_ROUTES.sessionEndpoint),
    }
  : {}

const keepCampaignParams = (event: BeforeSendEvent): BeforeSendEvent => {
  const url = new URL(event.url)
  const campaign = [...url.searchParams].filter(([key]) => key.startsWith('utm_'))
  url.search = new URLSearchParams(campaign).toString()
  return { ...event, url: url.href }
}

export const PageAnalytics = () => <Analytics {...ROUTES} beforeSend={keepCampaignParams} />

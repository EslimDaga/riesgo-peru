'use client'

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next'

const keepCampaignParams = (event: BeforeSendEvent): BeforeSendEvent => {
  const url = new URL(event.url)
  const campaign = [...url.searchParams].filter(([key]) => key.startsWith('utm_'))
  url.search = new URLSearchParams(campaign).toString()
  return { ...event, url: url.href }
}

export const PageAnalytics = () => <Analytics beforeSend={keepCampaignParams} />

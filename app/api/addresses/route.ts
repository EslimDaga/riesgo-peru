import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { MAX_ADDRESS_LENGTH, MIN_ADDRESS_LENGTH } from '@/lib/address-query'
import { findAddresses } from '@/lib/server/addresses'

const CACHE_HEADER = 'private, max-age=3600'

const searchSchema = z.object({
  q: z.string().trim().min(MIN_ADDRESS_LENGTH).max(MAX_ADDRESS_LENGTH),
  lat: z.coerce.number().min(-19).max(1).optional(),
  lng: z.coerce.number().min(-82).max(-68).optional(),
})

export const GET = async ({ nextUrl }: NextRequest) => {
  const search = searchSchema.safeParse(Object.fromEntries(nextUrl.searchParams))
  if (!search.success) return Response.json({ error: 'Invalid query' }, { status: 400 })
  const { q, lat, lng } = search.data
  const near = lat !== undefined && lng !== undefined ? { lat, lng } : undefined
  try {
    const addresses = await findAddresses(q, near)
    return Response.json(addresses, { headers: { 'Cache-Control': CACHE_HEADER } })
  } catch {
    return Response.json({ error: 'Address search is unavailable' }, { status: 502 })
  }
}

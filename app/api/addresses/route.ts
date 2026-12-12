import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { MAX_ADDRESS_LENGTH, MIN_ADDRESS_LENGTH } from '@/lib/address-query'
import { findAddresses } from '@/lib/server/addresses'

const querySchema = z.string().trim().min(MIN_ADDRESS_LENGTH).max(MAX_ADDRESS_LENGTH)
const CACHE_HEADER = 'private, max-age=3600'

export const GET = async ({ nextUrl }: NextRequest) => {
  const query = querySchema.safeParse(nextUrl.searchParams.get('q'))
  if (!query.success) return Response.json({ error: 'Invalid query' }, { status: 400 })
  try {
    const addresses = await findAddresses(query.data)
    return Response.json(addresses, { headers: { 'Cache-Control': CACHE_HEADER } })
  } catch {
    return Response.json({ error: 'Address search is unavailable' }, { status: 502 })
  }
}

'use client'

import { createContext, use, type ReactNode } from 'react'
import type { Manifest } from '@/lib/manifest'

const ManifestContext = createContext<Manifest | null>(null)

export const useManifest = () => {
  const manifest = use(ManifestContext)
  if (!manifest) throw new Error('useManifest needs AppProviders')
  return manifest
}

export const AppProviders = ({
  manifest,
  children,
}: {
  manifest: Manifest
  children: ReactNode
}) => <ManifestContext value={manifest}>{children}</ManifestContext>

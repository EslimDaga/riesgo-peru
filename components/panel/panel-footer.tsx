'use client'

import { ImageDownload02Icon } from '@hugeicons/core-free-icons'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { useMapStore } from '@/lib/map-store'

export const PanelFooter = ({ children }: { children?: ReactNode }) => {
  const setSharingImage = useMapStore((state) => state.setSharingImage)
  return (
    <div className="flex shrink-0 gap-2 border-t px-4 py-3 md:gap-2.5 max-md:group-data-[size=peek]/sheet:hidden md:px-6">
      {children}
      <Button size="compact" onClick={() => setSharingImage(true)} className="flex-1">
        <Icon icon={ImageDownload02Icon} size={19} />
        Compartir
      </Button>
    </div>
  )
}

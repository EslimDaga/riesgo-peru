'use client'

import { ImageDownload02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { useMapStore } from '@/lib/map-store'

export const PanelFooter = ({ title, detail }: { title: string; detail: string }) => {
  const setPanel = useMapStore((state) => state.setPanel)
  return (
    <div className="sticky bottom-0 -mx-5 flex items-center justify-between gap-4 border-t bg-card px-5 py-3 md:-mx-6 md:px-6">
      <p className="min-w-0">
        <span className="block truncate text-base leading-5 font-semibold">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">{detail}</span>
      </p>
      <Button onClick={() => setPanel('image')}>
        <Icon icon={ImageDownload02Icon} size={19} />
        Compartir
      </Button>
    </div>
  )
}

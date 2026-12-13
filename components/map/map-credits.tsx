import { clsx } from 'cn/lite'

export const MAP_CREDITS = [
  { label: '© Mapbox', href: 'https://www.mapbox.com/about/maps/' },
  { label: '© OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
  { label: 'Mejorar este mapa', href: 'https://www.mapbox.com/map-feedback/' },
] as const

export const MapCredits = ({ className }: { className?: string }) => (
  <p
    aria-label="Créditos del mapa"
    role="group"
    className={clsx(
      'flex flex-wrap justify-end gap-x-1.5 rounded-md bg-card/80 px-1 text-[10px] leading-5 text-card-foreground',
      className,
    )}
  >
    {MAP_CREDITS.map(({ label, href }) => (
      <a
        key={href}
        href={href}
        target="_blank"
        rel="noreferrer"
        className="relative whitespace-nowrap underline-offset-2 after:absolute after:-inset-x-1 after:-inset-y-1 hover:underline"
      >
        {label}
      </a>
    ))}
  </p>
)

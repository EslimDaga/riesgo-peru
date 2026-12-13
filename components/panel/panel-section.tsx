import type { ReactNode } from 'react'

type PanelSectionProps = { id?: string; title: string; children: ReactNode }

export const PanelSection = ({ id, title, children }: PanelSectionProps) => (
  <section id={id} className="pt-7">
    <h2 className="mb-2.5 text-lg leading-6 font-semibold">{title}</h2>
    {children}
  </section>
)

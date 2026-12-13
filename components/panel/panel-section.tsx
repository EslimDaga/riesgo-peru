import type { ReactNode } from 'react'

type PanelSectionProps = { title: string; children: ReactNode }

export const PanelSection = ({ title, children }: PanelSectionProps) => (
  <section className="pt-6">
    <h2 className="mb-2.5 text-lg leading-6 font-semibold">{title}</h2>
    {children}
  </section>
)

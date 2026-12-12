import type { HazardId } from './hazards.ts'

export const HAZARD_QUESTIONS: Record<HazardId, string> = {
  flood: '¿Tu barrio se puede inundar?',
  landslide: '¿Tu barrio puede sufrir un deslizamiento?',
  earthquake: '¿Qué tan propenso es tu distrito a los sismos?',
  fault: '¿Hay una falla geológica cerca de ti?',
  volcano: '¿Vives cerca de un volcán?',
  cold: '¿Cuántos días de helada tiene tu zona?',
  rain: '¿Cuánto llueve en tu zona?',
}

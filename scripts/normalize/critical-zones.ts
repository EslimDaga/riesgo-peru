export type CriticalZoneMap = 'flood' | 'landslide'

const PATTERNS: Record<CriticalZoneMap, RegExp> = {
  flood: /inun?daci|erosi[oó]n fluvial|desborde/i,
  landslide: /desliz|derrumb|flujo|huaic|ca[ií]da|avalanch|reptaci|movimiento|vuelco|alud/i,
}

export const belongsTo = (map: CriticalZoneMap, hazards: string) => PATTERNS[map].test(hazards)

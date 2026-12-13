export type CriticalZoneMap = 'flood' | 'landslide'

const PATTERNS: Record<CriticalZoneMap, RegExp> = {
  flood: /inund|inun?daci|erosi[oó]n fluvial|desborde/i,
  landslide:
    /desz?li|derrumb|fl?ujo|huaic|ca[ií]da|avalanch|reptaci|movimiento|vuelco|alud|aluvi|lahar/i,
}

export const belongsTo = (map: CriticalZoneMap, hazards: string) => PATTERNS[map].test(hazards)

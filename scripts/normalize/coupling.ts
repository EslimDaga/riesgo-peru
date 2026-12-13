const RAMP = [
  '#fffeb9',
  '#ffff78',
  '#d9ff39',
  '#afff06',
  '#ffd600',
  '#ff8000',
  '#ff3300',
  '#ff1600',
  '#9b0000',
]

const channelsOf = (color: string) =>
  [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16))

const RAMP_CHANNELS = RAMP.map(channelsOf)

export const couplingStep = (color: string) => {
  const channels = channelsOf(color)
  const distances = RAMP_CHANNELS.map((step) =>
    step.reduce((sum, value, index) => sum + (value - (channels[index] ?? 0)) ** 2, 0),
  )
  return distances.indexOf(Math.min(...distances)) + 1
}

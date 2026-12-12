const SETTLE_MS = 180

let flying = false

export const setFlying = (value: boolean) => {
  flying = value
}

const pause = (signal: AbortSignal | undefined) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, SETTLE_MS)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new DOMException('The tile left the screen', 'AbortError'))
      },
      { once: true },
    )
  })

export const waitWhileFlying = async (signal?: AbortSignal) => {
  if (flying) await pause(signal)
}

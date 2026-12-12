const GIGABYTE = 1_000_000_000

export const FREE_STORAGE_BYTES = 10 * GIGABYTE
export const MAX_STORAGE_BYTES = 8 * GIGABYTE

const toGigabytes = (bytes: number) => (bytes / GIGABYTE).toFixed(2)

export const assertFitsFreePlan = (storedBytes: number, newBytes: number) => {
  const total = storedBytes + newBytes
  if (total <= MAX_STORAGE_BYTES) return
  throw new Error(
    `Publishing needs ${toGigabytes(total)} GB and the limit is ${toGigabytes(MAX_STORAGE_BYTES)} GB. Nothing was uploaded.`,
  )
}

export const describeStorage = (bytes: number) =>
  `${toGigabytes(bytes)} GB stored of ${toGigabytes(FREE_STORAGE_BYTES)} free GB`

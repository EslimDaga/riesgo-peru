const POSITIONS = [3, 10, 17]

export const DotsIcon = ({ className }: { className?: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    width={21}
    height={21}
    fill="currentColor"
    className={className}
  >
    {POSITIONS.flatMap((y) =>
      POSITIONS.map((x) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="4.2" height="4.2" rx="1.3" />
      )),
    )}
  </svg>
)

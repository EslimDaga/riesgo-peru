export const PointMarker = () => (
  <span className="relative grid size-9.5 place-items-center">
    <span className="absolute inset-0 animate-ripple rounded-full bg-primary/35" />
    <span className="absolute inset-0 animate-ripple rounded-full bg-primary/25 [animation-delay:480ms]" />
    <span className="relative grid size-full animate-drop place-items-center rounded-full border-3 border-card bg-primary shadow-float">
      <span className="size-2.5 rounded-full bg-card" />
    </span>
  </span>
)

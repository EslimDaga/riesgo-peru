'use client'

const ErrorPage = ({ reset }: { reset: () => void }) => (
  <main className="grid min-h-dvh place-content-center gap-4 px-6 text-center">
    <h1 className="text-2xl font-bold">No pudimos cargar el mapa</h1>
    <button
      type="button"
      onClick={reset}
      className="h-12 rounded-full bg-primary px-6 font-semibold text-primary-foreground"
    >
      Reintentar
    </button>
  </main>
)

export default ErrorPage

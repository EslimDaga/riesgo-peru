import Link from 'next/link'

const NotFoundPage = () => (
  <main className="grid min-h-dvh place-content-center gap-4 px-6 text-center">
    <h1 className="text-2xl font-bold">Esta página no existe</h1>
    <Link href="/" className="font-semibold text-brand-ink underline underline-offset-4">
      Ir al mapa
    </Link>
  </main>
)

export default NotFoundPage

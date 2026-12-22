import { Link } from 'react-router-dom'
import { Plane } from 'lucide-react'

export default function Inicio() {
  return (
    <>
      <h1 className="text-4xl font-bold">¿A dónde vamos?</h1>
      <p className="mt-2 text-muted">Vuestro próximo viaje, organizado entre todos.</p>
      {/* Tarjeta de embarque: mostrará el próximo viaje y la cuenta atrás */}
      <section className="mt-8 overflow-hidden rounded-3xl bg-card shadow-lg">
        <div className="bg-[#0f5f59] p-6 text-white">
          <Plane className="text-sun" aria-hidden />
          <h2 className="mt-6 text-2xl font-bold">Aún no hay destino</h2>
          <p className="mt-1 text-white/80">Cuando crees un viaje, aquí verás cuánto falta.</p>
        </div>
        <div className="relative border-t-2 border-dashed border-line p-5">
          <span className="absolute -left-3 -top-3 size-6 rounded-full bg-bg" />
          <span className="absolute -right-3 -top-3 size-6 rounded-full bg-bg" />
          <Link to="/viajes" className="inline-block rounded-full bg-sun px-5 py-3 font-semibold text-[#132f38]">Ver mis viajes</Link>
        </div>
      </section>
    </>
  )
}

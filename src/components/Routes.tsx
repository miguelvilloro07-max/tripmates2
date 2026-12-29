import type { Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { card } from './ui'

type Leg = { city: string; arrive: string; depart: string }

export default function Routes({ trip }: { trip: Trip }) {
  const legs = useRows<Leg>('trip_legs', '*', trip.id)
  const sorted = [...(legs.rows ?? [])].sort((a, b) => a.arrive.localeCompare(b.arrive))
  const hops = sorted.slice(1).map((leg, i) => ({ from: sorted[i].city, to: leg.city, day: leg.arrive }))
  if (!hops.length) return null
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🚆 Rutas entre ciudades</h2>
      <p className="text-muted">Tren, bus y coche con horarios y precios en los enlaces. Para Polonia, el tren PKP Intercity suele ser lo más rápido entre Varsovia y Cracovia.</p>
      {hops.map(h => {
        const q = encodeURIComponent(`${h.from} ${h.to}`)
        return (
          <div key={h.from + h.to} className="rounded-2xl bg-bg p-3">
            <p className="font-semibold">{h.from} → {h.to} · {new Date(`${h.day}T12:00`).toLocaleDateString('es', { day: 'numeric', month: 'long' })}</p>
            <p className="mt-1 flex flex-wrap gap-3">
              <a className="text-sea underline" target="_blank" rel="noreferrer" href={`https://www.rome2rio.com/es/s/${encodeURIComponent(h.from)}/${encodeURIComponent(h.to)}`}>Comparar todo</a>
              <a className="text-sea underline" target="_blank" rel="noreferrer" href={`https://www.omio.es/search-frontend/results/${q}`}>Omio</a>
              <a className="text-sea underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/${encodeURIComponent(h.from)}/${encodeURIComponent(h.to)}/data=!4m2!4m1!3e3`}>Ruta en coche</a>
              <a className="text-sea underline" target="_blank" rel="noreferrer" href="https://www.intercity.pl/en/">PKP Intercity</a>
              <a className="text-sea underline" target="_blank" rel="noreferrer" href="https://www.flixbus.es/">FlixBus</a>
            </p>
          </div>
        )
      })}
    </section>
  )
}

import type { Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { today, type Proposal } from '../lib/proposals'
import { card } from './ui'

type Item = { title: string; day: string | null; start_time: string | null; notes: string | null }
type Leg = { city: string; arrive: string; depart: string }
const phrases: [string, string][] = [
  ['Hola / Gracias', 'Cześć / Dziękuję'], ['Por favor / Perdón', 'Proszę / Przepraszam'],
  ['¿Cuánto cuesta?', 'Ile to kosztuje?'], ['La cuenta, por favor', 'Poproszę rachunek'],
  ['¿Dónde está…?', 'Gdzie jest…?'], ['No entiendo', 'Nie rozumiem'],
]

export default function TravelMode({ trip }: { trip: Trip }) {
  const items = useRows<Item>('itinerary_items', '*', trip.id)
  const legs = useRows<Leg>('trip_legs', '*', trip.id)
  const proposals = useRows<Proposal & { kind: string; favorite: boolean }>('proposals', '*', trip.id)
  const now = today()
  if (now < trip.start_date || now > trip.end_date) return null
  const plan = (items.rows ?? []).filter(i => i.day === now).sort((a, b) => (a.start_time ?? '').localeCompare(b.start_time ?? ''))
  const city = (legs.rows ?? []).find(l => l.arrive <= now && now <= l.depart)?.city ?? trip.destination
  const stay = (proposals.rows ?? []).find(p => p.kind === 'stay' && p.favorite)
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🧭 Modo viaje: hoy en {city}</h2>
      {plan.length === 0 && <p className="text-muted">Hoy no hay planes en el itinerario. Día libre.</p>}
      {plan.map((i, n) => <p key={n}><strong>{i.start_time?.slice(0, 5) ?? '—'}</strong> {i.title}{i.notes ? ` · ${i.notes}` : ''}</p>)}
      {stay && (
        <p>🏨 {stay.title}
          {stay.data.lat && stay.data.lon && <> · <a className="text-sea underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${stay.data.lat},${stay.data.lon}`}>Cómo llegar</a></>}
        </p>
      )}
      <div>
        <h3 className="font-bold">Frases útiles en polaco</h3>
        {phrases.map(([es, pl]) => <p key={es}>{es}: <strong>{pl}</strong></p>)}
      </div>
      <p>🚨 Emergencias en Polonia: <strong>112</strong></p>
    </section>
  )
}

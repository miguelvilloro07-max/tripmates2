import { useState } from 'react'
import { useSession, useTrips } from '../hooks/useData'
import { card, input, secondary } from '../components/ui'
import type { Trip } from '../lib/supabase'

type Search = { origin: string; destination: string; start: string; end: string }

function TripPicker({ onPick }: { onPick: (t: Trip) => void }) {
  const { trips } = useTrips()
  if (!trips?.length) return null
  return (
    <label className="block">Usar los datos de un viaje
      <select className={input} defaultValue="" onChange={e => {
        const trip = trips.find(t => t.id === e.target.value)
        if (trip) onPick(trip)
      }}>
        <option value="" disabled>Elige un viaje</option>
        {trips.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
    </label>
  )
}

function links({ origin, destination, start, end }: Search) {
  const d = encodeURIComponent(destination.trim())
  const dates = start && end
  const flights = `Vuelos ${origin.trim() ? `de ${origin.trim()} ` : ''}a ${destination.trim()}${dates ? ` del ${start} al ${end}` : ''}`
  return [
    ['Buscar vuelos', `https://www.google.com/travel/flights?q=${encodeURIComponent(flights)}`],
    ['Buscar hoteles', `https://www.booking.com/searchresults.html?ss=${d}${dates ? `&checkin=${start}&checkout=${end}` : ''}`],
    ['Buscar apartamentos', `https://www.airbnb.es/s/${d}/homes${dates ? `?checkin=${start}&checkout=${end}` : ''}`],
    ['Buscar actividades', `https://www.getyourguide.es/s/?q=${d}`],
  ]
}

export default function Explorar() {
  const session = useSession()
  const [s, setS] = useState<Search>({ origin: '', destination: '', start: '', end: '' })
  const set = (key: keyof Search) => (e: { target: { value: string } }) => setS({ ...s, [key]: e.target.value })
  const badDates = Boolean(s.start && s.end && s.end < s.start)

  return (
    <>
      <h1 className="text-3xl font-bold">Explorar</h1>
      <section className={card}>
        {session && <TripPicker onPick={t => setS({ ...s, destination: t.destination, start: t.start_date, end: t.end_date })} />}
        <label className="block">Salida desde<input value={s.origin} onChange={set('origin')} placeholder="Zaragoza, Madrid..." className={input} /></label>
        <label className="block">Destino<input value={s.destination} onChange={set('destination')} className={input} /></label>
        <label className="block">Ida<input type="date" value={s.start} onChange={set('start')} className={input} /></label>
        <label className="block">Vuelta<input type="date" value={s.end} min={s.start} onChange={set('end')} className={input} /></label>
        {badDates && <p role="alert">La vuelta no puede ser anterior a la ida.</p>}
      </section>
      {s.destination.trim() && !badDates
        ? <div className="mt-6 flex flex-wrap gap-3">
            {links(s).map(([label, href]) => <a key={label} href={href} target="_blank" rel="noreferrer" className={secondary}>{label}</a>)}
          </div>
        : <p className="mt-6 text-muted">Escribe un destino para ver las búsquedas.</p>}
    </>
  )
}

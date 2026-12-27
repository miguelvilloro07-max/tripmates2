import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import Bookings from '../components/Bookings'
import Activities from '../components/Activities'
import AskMuse from '../components/AskMuse'
import { useTrips } from '../hooks/useData'
import { button, input, secondary } from '../components/ui'

const tabs = { flight: 'Vuelos', stay: 'Alojamientos', activity: 'Actividades' }

function Planner() {
  const { trips, error } = useTrips()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState<keyof typeof tabs>('flight')
  const trip = trips?.find(t => t.id === params.get('viaje')) ?? trips?.[0]

  if (!trips) return <p className="mt-6">{error || 'Cargando…'}</p>
  if (!trip) return <p className="mt-6">Primero necesitas un viaje. <Link to="/viajes" className="text-sea underline">Crear o unirme</Link></p>
  return (
    <>
      <label className="mt-6 block">Viaje
        <select value={trip.id} onChange={e => setParams({ viaje: e.target.value }, { replace: true })} className={input}>
          {trips.map(t => <option key={t.id} value={t.id}>{t.name} ({t.destination})</option>)}
        </select>
      </label>
      <div className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(tabs) as (keyof typeof tabs)[]).map(k => (
          <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={tab === k ? button : secondary}>{tabs[k]}</button>
        ))}
      </div>
      <AskMuse key={'muse-' + trip.id} trip={trip} />
      {tab === 'activity' ? <Activities key={trip.id} trip={trip} /> : <Bookings key={trip.id + tab} trip={trip} kind={tab} />}
    </>
  )
}

export default function Explorar() {
  return (
    <>
      <h1 className="text-3xl font-bold">Explorar</h1>
      <RequireAuth>{() => <Planner />}</RequireAuth>
    </>
  )
}

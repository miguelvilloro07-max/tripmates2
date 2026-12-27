import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { button, card, input } from './ui'

type Leg = { id: string; city: string; arrive: string; depart: string }

export default function Legs({ trip }: { trip: Trip }) {
  const legs = useRows<Leg>('trip_legs', '*', trip.id)
  const [error, setError] = useState('')
  const sorted = [...(legs.rows ?? [])].sort((a, b) => a.arrive.localeCompare(b.arrive))

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const { error } = await supabase.from('trip_legs').insert({
      trip_id: trip.id,
      city: String(data.get('city')).trim(),
      arrive: String(data.get('arrive')),
      depart: String(data.get('depart')),
    })
    if (error) setError('No se pudo añadir. ¿Has ejecutado fase11.sql en Supabase?')
    else { setError(''); form.reset(); legs.reload() }
  }

  return (
    <section className={card}>
      <h2 className="text-xl font-bold">Ciudades del viaje</h2>
      {sorted.length === 0 && <p className="text-muted">Añade cada ciudad con sus fechas para organizar vuelos, alojamiento y planes por tramo.</p>}
      <ul className="space-y-2">
        {sorted.map(leg => (
          <li key={leg.id} className="flex items-center justify-between gap-3 rounded-xl bg-bg px-3 py-2">
            <span><strong>{leg.city}</strong> · {new Date(leg.arrive + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'short' })} → {new Date(leg.depart + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'short' })}</span>
            <button className="text-muted underline" onClick={async () => { await supabase.from('trip_legs').delete().eq('id', leg.id); legs.reload() }}>Borrar</button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-4">
        <label>Ciudad<input name="city" required minLength={2} maxLength={80} placeholder="Cracovia" className={input} /></label>
        <label>Llegada<input name="arrive" type="date" required defaultValue={trip.start_date} className={input} /></label>
        <label>Salida<input name="depart" type="date" required defaultValue={trip.end_date} className={input} /></label>
        <button className={button}>Añadir ciudad</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}

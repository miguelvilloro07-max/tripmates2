import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { today, useProposals } from '../lib/proposals'
import SavedList from './SavedList'
import Flights from './Flights'
import Stays from './Stays'
import { button, card, input } from './ui'

type Field = [key: string, label: string, type?: string]
const fields: Record<'flight' | 'stay', Field[]> = {
  flight: [['title', 'Aerolínea'], ['salida', 'Aeropuerto de salida'], ['llegada', 'Aeropuerto de llegada'],
    ['ida', 'Horario de ida'], ['vuelta', 'Horario de vuelta'], ['escalas', 'Escalas'], ['duracion', 'Duración'],
    ['price', 'Precio por persona (€)', 'number'], ['equipaje', 'Equipaje'], ['link', 'Enlace', 'url'], ['consulta', 'Fecha de consulta', 'date']],
  stay: [['title', 'Nombre'], ['ubicacion', 'Ubicación'], ['price', 'Precio total (€)', 'number'], ['personas', 'Personas', 'number'],
    ['valoracion', 'Valoración'], ['link', 'Enlace', 'url'], ['ventajas', 'Ventajas', 'area'], ['inconvenientes', 'Inconvenientes', 'area'],
    ['consulta', 'Fecha de consulta', 'date']],
}

export default function Bookings({ trip, kind }: { trip: Trip; kind: 'flight' | 'stay' }) {
  const flight = kind === 'flight'
  const [error, setError] = useState('')
  const saved = useProposals(trip.id, kind)
  const labels = { ...Object.fromEntries(fields[kind].filter(([k]) => !['title', 'link', 'personas'].includes(k))), ...(flight && { numeros: 'Vuelos', total: 'Total' }) }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const { title, link, price, ...data } = Object.fromEntries(new FormData(form)) as Record<string, string>
    if (flight) data.vuelo = [title, data.ida, data.vuelta, data.salida, data.llegada].join('|').toLowerCase()
    const { error } = await supabase.from('proposals').insert({ trip_id: trip.id, kind, title: title.trim(), link: link || null, price: price ? Number(price) : null, data })
    setError(!error ? '' : error.code === '23505' ? 'Esa propuesta ya estaba guardada.' : `No se pudo guardar: ${error.message}`)
    if (!error) { form.reset(); saved.reload() }
  }

  return (
    <>
      {flight ? <Flights trip={trip} onSaved={saved.reload} /> : <Stays trip={trip} onSaved={saved.reload} />}

      <details className={card}>
        <summary className="cursor-pointer font-bold">Añadir una propuesta a mano</summary>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields[kind].map(([name, label, type = 'text']) => (
              <label key={name}>{label}
                {type === 'area'
                  ? <textarea name={name} maxLength={500} className={input} />
                  : <input name={name} type={type} className={input}
                      required={name === 'title' || name === 'consulta'}
                      maxLength={name === 'link' ? 2000 : 200}
                      min={name === 'personas' ? 1 : type === 'number' ? 0 : undefined}
                      step={name === 'price' ? '0.01' : undefined}
                      pattern={type === 'url' ? 'https?://.+' : undefined}
                      defaultValue={name === 'consulta' ? today() : name === 'personas' ? '2' : ''} />}
              </label>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <button className={button}>Guardar propuesta</button>
        </form>
      </details>

      <SavedList {...saved} tripId={trip.id} labels={labels} />
    </>
  )
}

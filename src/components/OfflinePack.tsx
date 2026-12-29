import { useState } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { button, card } from './ui'

const tables = ['trip_legs', 'proposals', 'itinerary_items', 'entries', 'emergency_contacts', 'trip_ideas', 'pot_entries', 'expenses']

export default function OfflinePack({ trip }: { trip: Trip }) {
  const [note, setNote] = useState('')
  const saved = localStorage.getItem(`offline-${trip.id}`)
  async function download() {
    setNote('Descargando…')
    const pack: Record<string, unknown> = { trip, saved_at: new Date().toISOString() }
    for (const table of tables) {
      const { data, error } = await supabase.from(table).select('*').eq('trip_id', trip.id)
      if (error) { setNote(`No se pudo descargar ${table}.`); return }
      pack[table] = data
      try { localStorage.setItem(`rows-${table}-${trip.id}`, JSON.stringify(data)) } catch { /* almacenamiento lleno */ }
    }
    try {
      localStorage.setItem(`offline-${trip.id}`, JSON.stringify(pack))
      setNote('✅ Viaje descargado. Itinerario, alojamiento, contactos e ideas se verán sin conexión.')
    } catch { setNote('El móvil no tiene espacio para guardar todo el viaje.') }
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">✈️ Modo sin conexión</h2>
      <p className="text-muted">{saved ? 'Este viaje ya está descargado en este móvil. Vuelve a descargarlo antes de salir para llevarlo al día.' : 'Descarga todo el viaje para usarlo en el avión o sin datos.'}</p>
      <button onClick={download} className={button}>Descargar para sin conexión</button>
      {note && <p role="status">{note}</p>}
    </section>
  )
}

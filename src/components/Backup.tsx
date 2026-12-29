import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { button, card, input, secondary } from './ui'

const tables = ['trip_legs', 'proposals', 'itinerary_items', 'entries', 'trip_ideas'] as const

export default function Backup({ trip }: { trip: Trip }) {
  const [note, setNote] = useState('')
  async function exportBackup() {
    const pack: Record<string, unknown> = { app: 'TripMates', version: 1, trip: { name: trip.name, destination: trip.destination, start_date: trip.start_date, end_date: trip.end_date, budget: trip.budget, description: trip.description } }
    for (const table of tables) {
      const { data, error } = await supabase.from(table).select('*').eq('trip_id', trip.id)
      if (error) { setNote(`No se pudo exportar ${table}.`); return }
      pack[table] = data
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' }))
    a.download = `tripmates-${trip.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`
    a.click(); URL.revokeObjectURL(a.href)
    setNote('✅ Copia descargada. Guárdala donde quieras.')
  }
  async function importBackup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const file = new FormData(e.currentTarget).get('file') as File
    if (!file?.size) return
    if (!confirm('Importar añadirá las ciudades, propuestas, itinerario, notas e ideas de la copia a este viaje. ¿Seguir?')) return
    try {
      const pack = JSON.parse(await file.text())
      if (pack.app !== 'TripMates') throw new Error()
      const { data: user } = await supabase.auth.getUser()
      const clean = (rows: Record<string, unknown>[]) => rows.map(({ id, trip_id, created_at, created_by, author_id, proposal_id, ...rest }) => rest)
      for (const table of tables) {
        const rows = clean(pack[table] ?? [])
        if (!rows.length) continue
        const withTrip = rows.map(r => table === 'trip_ideas'
          ? { ...r, trip_id: trip.id, author_id: user.user?.id }
          : { ...r, trip_id: trip.id })
        const { error } = await supabase.from(table).insert(withTrip)
        if (error) { setNote(`No se pudo importar ${table}.`); return }
      }
      setNote('✅ Copia importada en este viaje.')
    } catch { setNote('Ese archivo no es una copia de TripMates.') }
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">💾 Copia de seguridad</h2>
      <p className="text-muted">Exporta ciudades, propuestas, itinerario, notas e ideas a un archivo tuyo, e impórtalo en otro viaje cuando quieras.</p>
      <button onClick={exportBackup} className={secondary}>Exportar copia</button>
      <form onSubmit={importBackup} className="flex gap-2">
        <input name="file" type="file" accept="application/json" aria-label="Archivo de copia" className={input} />
        <button className={`${button} shrink-0`}>Importar</button>
      </form>
      {note && <p role="status">{note}</p>}
    </section>
  )
}

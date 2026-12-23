import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { today, useProposals } from '../lib/proposals'
import { categories, searchPlaces, type Category, type Place } from '../lib/osm'
import SavedList from './SavedList'
import { button, card, input, secondary } from './ui'

export default function Activities({ trip }: { trip: Trip }) {
  const [result, setResult] = useState<{ area: string; places: Place[]; category: Category }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const saved = useProposals(trip.id, 'activity')
  const done = new Set(saved.items?.map(p => p.link))

  async function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const category = String(f.get('category')) as Category
    setBusy(true); setError(''); setResult(undefined)
    try {
      setResult({ ...await searchPlaces(String(f.get('city')).trim(), category), category })
    } catch (err) {
      setError(err instanceof Error && err.name === 'Error' ? err.message : 'No se pudo buscar. Revisa la conexión.')
    }
    setBusy(false)
  }
  async function save(p: Place, category: Category) {
    const { error } = await supabase.from('proposals').insert({
      trip_id: trip.id, kind: 'activity', source: 'osm', title: p.name.slice(0, 200), link: p.link,
      data: { categoria: category, direccion: p.address, horario: p.hours, lat: p.lat, lon: p.lon, consulta: today() },
    })
    setError(error && error.code !== '23505' ? 'No se pudo guardar.' : '')
    saved.reload()
  }

  return (
    <>
      <form onSubmit={search} className={card}>
        <h2 className="text-xl font-bold">Buscar actividades</h2>
        <label className="block">Ciudad<input name="city" required maxLength={80} defaultValue={trip.destination} className={input} /></label>
        <label className="block">Categoría
          <select name="category" className={input}>{Object.keys(categories).map(c => <option key={c}>{c}</option>)}</select>
        </label>
        <button disabled={busy} className={button}>{busy ? 'Buscando…' : 'Buscar'}</button>
        {error && <p role="alert">{error}</p>}
        {result && (
          <>
            <p className="text-sm text-muted">{result.places.length ? 'Hasta 30 resultados, sin ordenar por valoración,' : 'Sin resultados'} a menos de 6 km del centro de {result.area}.</p>
            <ul className="space-y-3">
              {result.places.map(p => (
                <li key={p.link} className="flex items-center justify-between gap-3 border-t border-line pt-3">
                  <a href={p.link} target="_blank" rel="noreferrer" className="min-w-0 break-words underline">{p.name}</a>
                  <button type="button" disabled={done.has(p.link)} onClick={() => save(p, result.category)} className={`${secondary} disabled:opacity-50`}>
                    {done.has(p.link) ? 'Guardado' : 'Guardar'}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="text-sm text-muted">Datos © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">colaboradores de OpenStreetMap</a>. Pueden estar incompletos o desactualizados.</p>
      </form>
      <SavedList {...saved} labels={{ categoria: 'Categoría', direccion: 'Dirección', horario: 'Horario según OSM', consulta: 'Consultado' }} />
    </>
  )
}

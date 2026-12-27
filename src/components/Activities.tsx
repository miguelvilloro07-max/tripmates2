import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { today, useProposals } from '../lib/proposals'
import { categories, searchPlaces, type Category, type Place } from '../lib/osm'
import { activityMapLink } from '../lib/links'
import { searchActivities } from '../lib/searchApi'
import SavedList from './SavedList'
import { button, card, input, secondary } from './ui'

export default function Activities({ trip }: { trip: Trip }) {
  type ActivitySource = 'google' | 'osm'
  type SearchPlace = Place & { source: ActivitySource; rating?: string; reviews?: string }
  const [result, setResult] = useState<{ area: string; places: SearchPlace[]; category: Category; source: ActivitySource }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const saved = useProposals(trip.id, 'activity')
  const done = new Set(saved.items?.map(p => p.link))

  async function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const category = String(f.get('category')) as Category
    const source = String(f.get('source')) as ActivitySource
    const city = String(f.get('city')).trim()
    setBusy(true); setError(''); setResult(undefined)
    try {
      if (source === 'google') {
        const places = await searchActivities({ tripId: trip.id, city, category })
        setResult({
          area: city,
          category,
          source,
          places: places.map(place => ({ ...place, source })),
        })
      } else {
        const places = await searchPlaces(city, category)
        setResult({ ...places, category, source, places: places.places.map(place => ({ ...place, source })) })
      }
    } catch (err) {
      setError(err instanceof Error && err.name === 'Error' ? err.message : 'No se pudo buscar. Revisa la conexión.')
    }
    setBusy(false)
  }
  async function save(p: SearchPlace, category: Category) {
    const { error } = await supabase.from('proposals').insert({
      trip_id: trip.id, kind: 'activity', source: p.source === 'osm' ? 'osm' : 'manual', title: p.name.slice(0, 200), link: p.link,
      data: { fuente: p.source === 'google' ? 'Google Maps' : 'OpenStreetMap', categoria: category, direccion: p.address, horario: p.hours, lat: p.lat, lon: p.lon, valoracion: p.rating ?? '', resenas: p.reviews ?? '', consulta: today() },
    })
    setError(error && error.code !== '23505' ? 'No se pudo guardar.' : '')
    saved.reload()
  }

  return (
    <>
      <form onSubmit={search} className={card}>
        <h2 className="text-xl font-bold">Buscar actividades</h2>
        <label className="block">Ciudad<input name="city" required maxLength={80} defaultValue={trip.destination} className={input} /></label>
        <label className="block">Fuente de búsqueda
          <select name="source" className={input}>
            <option value="google">Google Maps (resultados en TripMates)</option>
            <option value="osm">OpenStreetMap</option>
          </select>
        </label>
        <label className="block">Categoría
          <select name="category" className={input}>{Object.keys(categories).map(c => <option key={c}>{c}</option>)}</select>
        </label>
        <button disabled={busy} className={button}>{busy ? 'Buscando…' : 'Buscar'}</button>
        <button type="button" onClick={e => {
          const form = e.currentTarget.form
          if (!form) return
          const city = String(new FormData(form).get('city') ?? '').trim()
          const category = String(new FormData(form).get('category') ?? '')
          if (city) window.open(activityMapLink(city, category), '_blank', 'noopener,noreferrer')
        }} className={secondary}>Buscar directamente en Google Maps</button>
        {error && <p role="alert">{error}</p>}
        {result && (
          <>
            <p className="text-sm text-muted">{result.places.length ? `${result.places.length} resultados` : 'Sin resultados'} de {result.source === 'google' ? 'Google Maps' : 'OpenStreetMap'} para {result.category} en {result.area}.</p>
            <ul className="space-y-3">
              {result.places.map(p => (
                <li key={p.link} className="flex items-center justify-between gap-3 border-t border-line pt-3">
                  <div className="min-w-0">
                    <a href={p.link} target="_blank" rel="noreferrer" className="break-words underline">{p.name}</a>
                    {p.address && <p className="text-sm text-muted">{p.address}</p>}
                    {p.rating && <p className="text-sm text-muted">Valoración: {p.rating}{p.reviews ? ` (${p.reviews} reseñas)` : ''}</p>}
                    {p.hours && <p className="text-sm text-muted">{p.hours}</p>}
                  </div>
                  <button type="button" disabled={done.has(p.link)} onClick={() => save(p, result.category)} className={`${secondary} disabled:opacity-50`}>
                    {done.has(p.link) ? 'Guardado' : 'Guardar'}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="text-sm text-muted">Google Maps usa tu clave de SerpApi y puede consumir consultas; OpenStreetMap es una alternativa gratuita, pero sus servicios comunitarios pueden saturarse. Comprueba horarios y datos con el establecimiento.</p>
        <p className="text-sm text-muted">Datos © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">colaboradores de OpenStreetMap</a>.</p>
      </form>
      <SavedList {...saved} tripId={trip.id} labels={{ fuente: 'Fuente', categoria: 'Categoría', direccion: 'Dirección', valoracion: 'Valoración', resenas: 'Reseñas', horario: 'Horario', consulta: 'Consultado' }} />
    </>
  )
}

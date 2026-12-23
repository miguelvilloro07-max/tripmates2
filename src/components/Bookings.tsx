import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { today, useProposals } from '../lib/proposals'
import { flightLinks, stayLinks, type Search, type SearchLink } from '../lib/links'
import AirportPicker from './AirportPicker'
import SavedList from './SavedList'
import { button, card, input, secondary } from './ui'

type Field = [key: string, label: string, type?: string]
const isAirportCode = (value: string) => /^[a-z]{3}$/i.test(value.trim())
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
  const [s, setS] = useState<Search>({
    from: '',
    to: flight && !isAirportCode(trip.destination) ? '' : trip.destination,
    start: trip.start_date,
    end: trip.end_date,
    people: '2',
    max: '',
    direct: false,
  })
  const set = (k: keyof Search) => (e: { target: { value: string } }) => setS({ ...s, [k]: e.target.value })
  function setAirport(k: 'from' | 'to', value: string) {
    setS({ ...s, [k]: value })
    setLinks([])
    setError('')
    setSuccess('')
  }
  const [links, setLinks] = useState<SearchLink[]>([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [savingSearch, setSavingSearch] = useState(false)
  const saved = useProposals(trip.id, kind)
  const labels = Object.fromEntries(fields[kind].filter(([k]) => !['title', 'link', 'personas'].includes(k)))

  function search(e: FormEvent) {
    e.preventDefault()
    if (flight && (!isAirportCode(s.from) || !isAirportCode(s.to))) {
      setError('Para rellenar las tres webs de vuelos, introduce los códigos IATA de 3 letras del origen y destino, por ejemplo MAD y BCN.')
      return
    }
    if (!s.start || !s.end || s.end < s.start) {
      setError(flight ? 'La vuelta debe ser el mismo día o después de la ida.' : 'La salida debe ser el mismo día o después de la entrada.')
      return
    }
    setError('')
    const nextLinks = flight ? flightLinks(s) : stayLinks(s)
    setLinks(nextLinks)
    openAll(nextLinks)
  }

  function openAll(searchLinks: SearchLink[]) {
    for (const [, url] of searchLinks) window.open(url, '_blank', 'noopener,noreferrer')
  }

  async function saveSearch() {
    setSavingSearch(true)
    setError('')
    setSuccess('')
    const data: Record<string, string> = {
      saved_search: 'true',
      search_to: s.to.trim(),
      search_start: s.start,
      search_end: s.end,
      search_people: s.people,
    }
    if (flight) {
      data.search_from = s.from.trim()
      data.search_max = s.max
      data.search_direct = String(s.direct)
    }
    const title = flight
      ? `Búsqueda de vuelos: ${s.from.trim()} → ${s.to.trim()}`
      : `Búsqueda de alojamiento: ${s.to.trim()}`
    const { error } = await supabase.from('proposals').insert({
      trip_id: trip.id,
      kind,
      title: title.slice(0, 200),
      link: links[0]?.[1] ?? null,
      source: 'manual',
      data,
    })
    setSavingSearch(false)
    if (error) setError('No se pudo guardar la búsqueda. Revisa la conexión e inténtalo de nuevo.')
    else {
      setSuccess('Búsqueda guardada en las propuestas del viaje.')
      saved.reload()
    }
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const { title, link, price, ...data } = Object.fromEntries(new FormData(form)) as Record<string, string>
    const { error } = await supabase.from('proposals').insert({ trip_id: trip.id, kind, title: title.trim(), link: link || null, price: price ? Number(price) : null, data })
    setError(error ? 'No se pudo guardar. Revisa los datos y la conexión.' : '')
    if (!error) { form.reset(); saved.reload() }
  }

  return (
    <>
      <form onSubmit={search} onChange={() => { setLinks([]); setError(''); setSuccess('') }} className={card}>
        <h2 className="text-xl font-bold">{flight ? 'Buscar vuelos' : 'Buscar alojamiento'}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {flight && <AirportPicker label="Origen" value={s.from} placeholder="Busca ciudad, aeropuerto o código" onChange={value => setAirport('from', value)} />}
          {flight
            ? <AirportPicker label="Destino" value={s.to} placeholder="Busca ciudad, aeropuerto o código" onChange={value => setAirport('to', value)} />
            : <label>Ciudad<input required maxLength={80} value={s.to} onChange={set('to')} className={input} /></label>}
          <label>{flight ? 'Ida' : 'Entrada'}<input type="date" required value={s.start} onChange={set('start')} className={input} /></label>
          <label>{flight ? 'Vuelta' : 'Salida'}<input type="date" required min={s.start} value={s.end} onChange={set('end')} className={input} /></label>
          <label>{flight ? 'Pasajeros' : 'Huéspedes'}<input type="number" required min="1" max={flight ? 9 : 16} value={s.people} onChange={set('people')} className={input} /></label>
          {flight && <label>Máximo por persona (€)<input type="number" min="1" step="1" value={s.max} onChange={set('max')} className={input} /></label>}
        </div>
        {flight && <label className="flex gap-2"><input type="checkbox" checked={s.direct} onChange={e => setS({ ...s, direct: e.target.checked })} />Solo vuelos directos</label>}
        <p className="text-sm text-muted">TripMates prepara búsquedas en tres webs; sus resultados y precios los proporciona cada proveedor.</p>
        {error && <p role="alert">{error}</p>}
        {success && <p role="status" className="text-sea">{success}</p>}
        <button className={button}>Buscar en 3 sitios</button>
        {links.length > 0 && (
          <>
            <div className="flex flex-wrap gap-3">
              {links.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer" className={secondary}>{name}</a>)}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => openAll(links)} className={button}>Abrir las 3 búsquedas</button>
              <button type="button" disabled={savingSearch} onClick={saveSearch} className={secondary}>
                {savingSearch ? 'Guardando…' : 'Guardar búsqueda en el viaje'}
              </button>
            </div>
            <p className="text-sm text-muted">{flight
              ? 'Google Flights recibe la búsqueda en texto; Skyscanner y Kayak necesitan códigos de aeropuerto de 3 letras. Revisa filtros y precios en cada web.'
              : 'Se incluyen ciudad, fechas y huéspedes. Revisa disponibilidad y precios en cada web.'}</p>
            <p className="text-sm text-muted">Si el navegador bloquea varias pestañas, usa los enlaces individuales.</p>
            <p className="text-sm text-muted">Guardar búsqueda conserva los criterios, no los precios de los proveedores. Para guardar una opción concreta, usa «Añadir una propuesta a mano».</p>
          </>
        )}
      </form>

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
                      defaultValue={name === 'consulta' ? today() : name === 'personas' ? s.people : ''} />}
              </label>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <button className={button}>Guardar propuesta</button>
        </form>
      </details>

      <SavedList {...saved} labels={labels} max={flight ? s.max : undefined} />
    </>
  )
}

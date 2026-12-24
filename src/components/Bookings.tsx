import { useRef, useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { today, useProposals } from '../lib/proposals'
import { flightLinks, stayLinks, type Search, type SearchLink } from '../lib/links'
import { searchFlights, searchStays, type FlightOffer, type HotelOffer } from '../lib/searchApi'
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

function money(amount: number, currency: string) {
  return amount.toLocaleString('es', { style: 'currency', currency })
}

function durationLabel(value: string) {
  return value.replace(/^PT/, '').replace(/H/, ' h ').replace(/M/, ' min').trim()
}

function localDate(value: string) {
  return new Date(value).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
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
    rooms: '1',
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
  const savedSearches = useRef(new Set<string>())
  const searchesSaving = useRef(new Set<string>())
  const [savingOffer, setSavingOffer] = useState('')
  const [searching, setSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [flightResults, setFlightResults] = useState<FlightOffer[]>([])
  const [stayResults, setStayResults] = useState<HotelOffer[]>([])
  const [sortOrder, setSortOrder] = useState<'price-asc' | 'price-desc'>('price-asc')
  const [minimumRating, setMinimumRating] = useState('0')
  const saved = useProposals(trip.id, kind)
  const labels: Record<string, string> = {
    ...Object.fromEntries(fields[kind].filter(([k]) => !['title', 'link', 'personas'].includes(k))),
    live_provider: 'Proveedor',
    live_retrieved_at: 'Consultado',
    flight_outbound: 'Ida',
    flight_return: 'Vuelta',
    flight_duration: 'Duración',
    flight_stops: 'Escalas',
    flight_ticketing_date: 'Emitir antes del',
    hotel_address: 'Dirección',
    hotel_room: 'Habitación',
    hotel_board: 'Régimen',
    hotel_cancellation: 'Cancelación',
    hotel_rating: 'Categoría',
  }
  const sortedFlights = [...flightResults].sort((a, b) =>
    (sortOrder === 'price-asc' ? 1 : -1) * (a.price - b.price))
  const filteredStays = stayResults
    .filter(offer => Number(offer.rating ?? 0) >= Number(minimumRating))
    .sort((a, b) => (sortOrder === 'price-asc' ? 1 : -1) * (a.price - b.price))

  function search(e: FormEvent) {
    void runSearch(e)
  }

  async function runSearch(e: FormEvent) {
    e.preventDefault()
    if (flight && (!isAirportCode(s.from) || !isAirportCode(s.to))) {
      setError('Para rellenar las tres webs de vuelos, introduce los códigos IATA de 3 letras del origen y destino, por ejemplo MAD y BCN.')
      return
    }
    if (!s.start || !s.end || (flight ? s.end < s.start : s.end <= s.start)) {
      setError(flight ? 'La vuelta debe ser el mismo día o después de la ida.' : 'La salida debe ser el día siguiente o posterior a la entrada.')
      return
    }
    setError('')
    const nextLinks = flight ? flightLinks(s) : stayLinks(s)
    setLinks(nextLinks)
    setSuccess('')
    setHasSearched(true)
    setFlightResults([])
    setStayResults([])
    setSearching(true)
    try {
      if (flight) {
        const results = await searchFlights({
          tripId: trip.id,
          origin: s.from.trim().toUpperCase(),
          destination: s.to.trim().toUpperCase(),
          departureDate: s.start,
          returnDate: s.end,
          adults: Number(s.people),
          maxPrice: s.max ? Number(s.max) : undefined,
          nonStop: s.direct,
        })
        setFlightResults(results)
        setSuccess(`${results.length} ${results.length === 1 ? 'vuelo encontrado' : 'vuelos encontrados'} con Google Flights.`)
      } else {
        const results = await searchStays({
          tripId: trip.id,
          city: s.to.trim(),
          checkInDate: s.start,
          checkOutDate: s.end,
          adults: Number(s.people),
        })
        setStayResults(results)
        setSuccess(`${results.length} ${results.length === 1 ? 'alojamiento encontrado' : 'alojamientos encontrados'} con Google Hotels.`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la búsqueda dentro de TripMates.')
    } finally {
      setSearching(false)
    }
  }

  function openAll(searchLinks: SearchLink[]) {
    for (const [, url] of searchLinks) window.open(url, '_blank', 'noopener,noreferrer')
  }

  function searchData() {
    return {
      search_from: flight ? s.from.trim().toUpperCase() : '',
      search_to: s.to.trim(),
      search_start: s.start,
      search_end: s.end,
      search_people: s.people,
      search_max: flight ? s.max : '',
      search_direct: flight ? String(s.direct) : 'false',
    }
  }

  async function saveOffer(id: string, title: string, price: number, data: Record<string, string>, offerLink?: string | null) {
    setSavingOffer(id)
    setError('')
    try {
      const { error } = await supabase.from('proposals').insert({
        trip_id: trip.id,
        kind,
        title: title.slice(0, 200),
        link: offerLink ?? links[0]?.[1] ?? null,
        price,
        source: 'manual',
        data: {
          ...searchData(),
          ...data,
          live_offer: 'true',
          live_provider: 'Google via SerpApi',
          live_retrieved_at: new Date().toISOString(),
        },
      })
      if (error) setError('No se pudo guardar la oferta. Revisa la conexión e inténtalo de nuevo.')
      else {
        setSuccess('Oferta guardada en las propuestas del viaje.')
        saved.reload()
      }
    } catch {
      setError('No se pudo guardar la oferta. Revisa la conexión e inténtalo de nuevo.')
    } finally {
      setSavingOffer('')
    }
  }

  function saveFlight(offer: FlightOffer) {
    const summarize = (itinerary: FlightOffer['itineraries'][number]) =>
      itinerary.segments.map(segment =>
        `${segment.flightNumber} ${segment.departure} ${localDate(segment.departureAt)} → ${segment.arrival} ${localDate(segment.arrivalAt)}`,
      ).join(' · ')
    const outbound = offer.itineraries[0]
    const returning = offer.itineraries[1]
    const title = `${s.from.toUpperCase()} → ${s.to.toUpperCase()} · ${money(offer.price, offer.currency)}`
    return saveOffer(`flight-${offer.id}`, title, offer.price, {
      flight_outbound: summarize(outbound),
      flight_return: returning ? summarize(returning) : '',
      flight_duration: offer.itineraries.map(itinerary => durationLabel(itinerary.duration)).join(' ida / vuelta '),
      flight_stops: offer.itineraries.map(itinerary => String(Math.max(0, itinerary.segments.length - 1))).join(' ida / vuelta '),
      flight_ticketing_date: offer.ticketingDate ?? '',
    }, offer.link)
  }

  function saveStay(offer: HotelOffer) {
    return saveOffer(`stay-${offer.id}`, `${offer.name} · ${money(offer.price, offer.currency)}`, offer.price, {
      hotel_address: offer.address ?? '',
      hotel_room: offer.room ?? '',
      hotel_board: offer.board ?? '',
      hotel_cancellation: offer.cancellation ?? '',
      hotel_rating: offer.rating ?? '',
    }, offer.link)
  }

  async function saveSearch() {
    const searchKey = JSON.stringify([
      trip.id,
      kind,
      s.from.trim().toUpperCase(),
      s.to.trim(),
      s.start,
      s.end,
      s.people,
      flight ? s.max : '',
      flight ? s.direct : false,
      flight ? '' : s.rooms ?? '1',
    ])
    if (savedSearches.current.has(searchKey)) {
      setSuccess('Esta búsqueda ya está guardada en las propuestas del viaje.')
      return
    }
    if (searchesSaving.current.has(searchKey)) return

    searchesSaving.current.add(searchKey)
    setSavingSearch(true)
    setError('')
    setSuccess('')
    const data: Record<string, string> = {
      saved_search: 'true',
      search_to: s.to.trim(),
      search_start: s.start,
      search_end: s.end,
      search_people: s.people,
      search_rooms: flight ? '' : s.rooms ?? '1',
    }
    if (flight) {
      data.search_from = s.from.trim()
      data.search_max = s.max
      data.search_direct = String(s.direct)
    }
    const title = flight
      ? `Búsqueda de vuelos: ${s.from.trim()} → ${s.to.trim()}`
      : `Búsqueda de alojamiento: ${s.to.trim()}`
    try {
      const { error } = await supabase.from('proposals').insert({
        trip_id: trip.id,
        kind,
        title: title.slice(0, 200),
        link: links[0]?.[1] ?? null,
        source: 'manual',
        data,
      })
      if (error) {
        setError('No se pudo guardar la búsqueda. Revisa la conexión e inténtalo de nuevo.')
      } else {
        savedSearches.current.add(searchKey)
        setSuccess('Búsqueda guardada en las propuestas del viaje.')
        saved.reload()
      }
    } catch {
      setError('No se pudo guardar la búsqueda. Revisa la conexión e inténtalo de nuevo.')
    } finally {
      searchesSaving.current.delete(searchKey)
      setSavingSearch(searchesSaving.current.size > 0)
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
      <form onSubmit={search} onChange={() => {
        setLinks([])
        setError('')
        setSuccess('')
        setHasSearched(false)
        setFlightResults([])
        setStayResults([])
      }} className={card}>
        <h2 className="text-xl font-bold">{flight ? 'Buscar vuelos' : 'Buscar alojamiento'}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {flight && <AirportPicker label="Origen" value={s.from} placeholder="Busca ciudad, aeropuerto o código" disabled={searching} onChange={value => setAirport('from', value)} />}
          {flight
            ? <AirportPicker label="Destino" value={s.to} placeholder="Busca ciudad, aeropuerto o código" disabled={searching} onChange={value => setAirport('to', value)} />
            : <label>Ciudad<input required maxLength={80} disabled={searching} value={s.to} onChange={set('to')} className={input} /></label>}
          <label>{flight ? 'Ida' : 'Entrada'}<input type="date" required disabled={searching} value={s.start} onChange={set('start')} className={input} /></label>
          <label>{flight ? 'Vuelta' : 'Salida'}<input type="date" required disabled={searching} min={s.start} value={s.end} onChange={set('end')} className={input} /></label>
          <label>{flight ? 'Pasajeros' : 'Adultos'}<input type="number" required min="1" max={flight ? 9 : 20} disabled={searching} value={s.people} onChange={set('people')} className={input} /></label>
          {!flight && <label>Habitaciones para comparar fuera<input type="number" required min="1" max="10" disabled={searching} value={s.rooms ?? '1'} onChange={set('rooms')} className={input} /></label>}
          {flight && <label>Máximo por persona (€)<input type="number" min="1" step="1" disabled={searching} value={s.max} onChange={set('max')} className={input} /></label>}
        </div>
        {flight && <label className="flex gap-2"><input type="checkbox" disabled={searching} checked={s.direct} onChange={e => setS({ ...s, direct: e.target.checked })} />Solo vuelos directos</label>}
        <p className="text-sm text-muted">TripMates consulta resultados de Google Flights y Google Hotels a través de SerpApi. Para grupos grandes puedes indicar hasta 20 adultos; las habitaciones se aplican a Booking y Expedia al comparar fuera. Confirma la distribución y el precio final en el proveedor.</p>
        {error && <p role="alert">{error}</p>}
        {success && <p role="status" className="text-sea">{success}</p>}
        <button disabled={searching} className={button}>{searching ? 'Buscando…' : 'Buscar dentro de TripMates'}</button>
        {links.length > 0 && (
          <>
            <p className="text-sm font-semibold">¿Quieres comparar en otros sitios?</p>
            <div className="flex flex-wrap gap-3">
              {links.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer" onClick={() => void saveSearch()} className={secondary}>{name}</a>)}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => { void saveSearch(); openAll(links) }} className={secondary}>Abrir en los sitios externos</button>
              <button type="button" disabled={savingSearch || searching} onClick={saveSearch} className={secondary}>
                {savingSearch ? 'Guardando…' : 'Guardar búsqueda en el viaje'}
              </button>
            </div>
            <p className="text-sm text-muted">Al abrir un enlace externo, TripMates guarda automáticamente los criterios de búsqueda en el viaje. También puedes guardarlos aquí sin salir; los resultados externos conservan los mismos criterios cuando el proveedor admite esos parámetros.</p>
          </>
        )}
      </form>

      {flight && hasSearched && !searching && !error && flightResults.length === 0 && (
        <p className="mt-6 rounded-2xl border border-line bg-card p-4 text-muted">Google Flights no encontró vuelos para esos datos. Prueba otras fechas o compara en los sitios externos.</p>
      )}
      {flightResults.length > 0 && (
        <section className="mt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Vuelos encontrados</h2>
            <label>Ordenar por
              <select value={sortOrder} onChange={e => setSortOrder(e.target.value as 'price-asc' | 'price-desc')} className={input}>
                <option value="price-asc">Precio más bajo</option>
                <option value="price-desc">Precio más alto</option>
              </select>
            </label>
          </div>
          {sortedFlights.map(offer => (
            <article key={offer.id} className="rounded-2xl border border-line bg-card p-4">
              <p className="text-xl font-bold">{money(offer.price, offer.currency)} <span className="text-sm font-normal text-muted">por pasajero</span></p>
              {offer.itineraries.map((itinerary, index) => (
                <div key={`${offer.id}-${index}`} className="mt-3 border-t border-line pt-3">
                  <p className="font-semibold">{index === 0 ? 'Ida' : 'Vuelta'} · {durationLabel(itinerary.duration)} · {Math.max(0, itinerary.segments.length - 1)} escalas</p>
                  {itinerary.segments.map(segment => (
                    <p key={`${segment.flightNumber}-${segment.departureAt}`} className="mt-1 text-sm text-muted">
                      {segment.flightNumber}: {segment.departure} {localDate(segment.departureAt)} → {segment.arrival} {localDate(segment.arrivalAt)}
                    </p>
                  ))}
                </div>
              ))}
              {offer.link && <a href={offer.link} target="_blank" rel="noreferrer" onClick={() => void saveSearch()} className="mt-2 inline-block text-sea underline">Ver resultado externo</a>}
              <button type="button" disabled={savingOffer === `flight-${offer.id}`} onClick={() => saveFlight(offer)} className={`${secondary} mt-3`}>
                {savingOffer === `flight-${offer.id}` ? 'Guardando…' : 'Guardar esta oferta'}
              </button>
            </article>
          ))}
        </section>
      )}
      {!flight && hasSearched && !searching && !error && stayResults.length === 0 && (
        <p className="mt-6 rounded-2xl border border-line bg-card p-4 text-muted">Google Hotels no encontró alojamientos disponibles para esos datos. Prueba otras fechas o compara en los sitios externos.</p>
      )}
      {stayResults.length > 0 && (
        <section className="mt-6 space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-xl font-bold">Alojamientos encontrados</h2>
            <div className="flex flex-wrap gap-3">
              <label>Valoración mínima
                <select value={minimumRating} onChange={e => setMinimumRating(e.target.value)} className={input}>
                  <option value="0">Cualquiera</option>
                  <option value="3">3 o más</option>
                  <option value="4">4 o más</option>
                  <option value="4.5">4,5 o más</option>
                </select>
              </label>
              <label>Ordenar por
                <select value={sortOrder} onChange={e => setSortOrder(e.target.value as 'price-asc' | 'price-desc')} className={input}>
                  <option value="price-asc">Precio más bajo</option>
                  <option value="price-desc">Precio más alto</option>
                </select>
              </label>
            </div>
          </div>
          {filteredStays.length === 0 && <p className="text-muted">No hay alojamientos con esa valoración. Prueba «Cualquiera».</p>}
          {filteredStays.map(offer => (
            <article key={offer.id} className="rounded-2xl border border-line bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h3 className="text-lg font-bold">{offer.name}</h3>
                <p className="text-xl font-bold">{money(offer.price, offer.currency)} <span className="text-sm font-normal text-muted">total</span></p>
              </div>
              {offer.rating && <p className="mt-1 text-sm text-muted">Categoría: {offer.rating}</p>}
              {offer.address && <p className="mt-1 text-sm text-muted">{offer.address}</p>}
              {offer.room && <p className="mt-2">{offer.room}</p>}
              {offer.board && <p className="mt-1 text-sm text-muted">Régimen: {offer.board}</p>}
              {offer.cancellation && <p className="mt-1 text-sm text-muted">{offer.cancellation}</p>}
              {offer.link && <a href={offer.link} target="_blank" rel="noreferrer" onClick={() => void saveSearch()} className="mt-2 inline-block text-sea underline">Ver resultado externo</a>}
              <button type="button" disabled={savingOffer === `stay-${offer.id}`} onClick={() => saveStay(offer)} className={`${secondary} mt-3`}>
                {savingOffer === `stay-${offer.id}` ? 'Guardando…' : 'Guardar esta oferta'}
              </button>
            </article>
          ))}
        </section>
      )}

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

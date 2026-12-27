import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { euro, today } from '../lib/proposals'
import { stayLinks } from '../lib/links'
import { searchStays, type HotelOffer } from '../lib/searchApi'
import { button, card, input, secondary } from './ui'

type Query = {
  city: string; checkIn: string; checkOut: string; adults: number; rooms: number
  bedrooms: number; rentals: boolean; freeCancellation: boolean; kitchen: boolean
  sort: 'price' | 'rating' | 'reviews'
}

const nights = (q: Query) => Math.round((Date.parse(q.checkOut) - Date.parse(q.checkIn)) / 86400000)
const hasKitchen = (offer: HotelOffer) =>
  (offer.amenities ?? []).some(a => /kitchen|cocina/i.test(a))

export default function Stays({ trip, onSaved }: { trip: Trip; onSaved: () => void }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [query, setQuery] = useState<Query>()
  const [results, setResults] = useState<HotelOffer[]>([])

  async function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const q: Query = {
      city: String(f.get('city')).trim(),
      checkIn: String(f.get('checkIn')),
      checkOut: String(f.get('checkOut')),
      adults: Number(f.get('adults')),
      rooms: Number(f.get('rooms')) || 1,
      bedrooms: Number(f.get('bedrooms')) || 0,
      rentals: f.has('rentals'),
      freeCancellation: f.has('freeCancellation'),
      kitchen: f.has('kitchen'),
      sort: String(f.get('sort')) as Query['sort'],
    }
    setBusy(true); setMessage(''); setResults([]); setQuery(q)
    try {
      const offers = await searchStays({
        tripId: trip.id,
        city: q.city,
        checkInDate: q.checkIn,
        checkOutDate: q.checkOut,
        adults: q.adults,
        bedrooms: q.bedrooms,
        vacationRentals: q.rentals,
        // En hoteles filtra el proveedor; en alquileres filtramos aquí por la oferta.
        freeCancellation: q.freeCancellation && !q.rentals,
        onlyFreeCancellation: q.freeCancellation && q.rentals,
        sort: q.sort,
      })
      const visible = q.kitchen ? offers.filter(hasKitchen) : offers
      setResults(visible)
      if (!visible.length) setMessage('Sin resultados con esos filtros. Prueba sin cancelación gratis o como hoteles en vez de apartamentos.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo completar la búsqueda de alojamiento.')
    } finally {
      setBusy(false)
    }
  }

  async function save(offer: HotelOffer) {
    if (!query) return
    const ventajas = [
      offer.freeCancellation ? 'Cancelación gratis' : '',
      hasKitchen(offer) ? 'Cocina' : '',
      ...(offer.amenities ?? []).slice(0, 6),
    ].filter(Boolean).join(', ')
    const { error } = await supabase.from('proposals').insert({
      trip_id: trip.id,
      kind: 'stay',
      title: offer.name,
      link: offer.link,
      price: offer.price,
      source: 'google',
      data: {
        ubicacion: offer.address ?? query.city,
        personas: String(query.adults),
        valoracion: [offer.rating, offer.reviews ? `${offer.reviews} reseñas` : ''].filter(Boolean).join(' · '),
        ventajas,
        inconvenientes: offer.freeCancellation ? '' : 'Cancelación gratis no confirmada',
        consulta: today(),
        entrada: query.checkIn,
        salida: query.checkOut,
        noches: String(nights(query)),
      },
    })
    setMessage(!error ? 'Alojamiento guardado en el viaje.' : error.code === '23505' ? 'Esa propuesta ya estaba guardada.' : `No se pudo guardar: ${error.message}`)
    if (!error) onSaved()
  }

  const links = query && stayLinks({
    from: '', to: query.city, start: query.checkIn, end: query.checkOut,
    people: String(query.adults), max: '', direct: false, rooms: String(query.rooms),
  })

  return (
    <>
      <form onSubmit={search} className={card}>
        <h2 className="text-xl font-bold">Buscar alojamiento</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>Ciudad<input name="city" required defaultValue={trip.destination} className={input} /></label>
          <label>Ordenar por
            <select name="sort" defaultValue="price" className={input}>
              <option value="price">Precio total</option>
              <option value="rating">Valoración</option>
              <option value="reviews">Más reseñas</option>
            </select>
          </label>
          <label>Entrada<input name="checkIn" type="date" required defaultValue={trip.start_date} className={input} /></label>
          <label>Salida<input name="checkOut" type="date" required defaultValue={trip.end_date} className={input} /></label>
          <label>Huéspedes<input name="adults" type="number" required min="1" max="20" defaultValue="2" className={input} /></label>
          <label>Habitaciones (para enlaces externos)<input name="rooms" type="number" min="1" max="10" defaultValue="1" className={input} /></label>
          <label>Dormitorios mínimos (apartamentos)<input name="bedrooms" type="number" min="0" max="10" defaultValue="0" className={input} /></label>
        </div>
        <label className="flex gap-2"><input type="checkbox" name="rentals" />Solo apartamentos / alquileres vacacionales</label>
        <label className="flex gap-2"><input type="checkbox" name="freeCancellation" defaultChecked />Solo con cancelación gratis</label>
        <label className="flex gap-2"><input type="checkbox" name="kitchen" />Solo con cocina</label>
        <button disabled={busy} className={button}>{busy ? 'Buscando…' : '🔍 Buscar alojamiento'}</button>
        <p className="text-sm text-muted">
          Precios reales de Google Hotels vía SerpApi para toda la estancia y todos los huéspedes.
          El precio final, impuestos y condiciones de cancelación se confirman al abrir cada opción.
        </p>
      </form>
      {message && <p role="status" className="mt-4 font-semibold">{message}</p>}
      {results.length > 0 && query && (
        <section className={card}>
          <h3 className="text-lg font-bold">{query.city}: {results.length} opciones para {query.adults} huéspedes, {nights(query)} noches</h3>
          {query.adults > 6 && <p className="text-sm text-muted">Google Hotels busca como máximo 6 huéspedes, así que los precios son de una búsqueda para 6. Para {query.adults} pueden subir o hacer falta dos unidades: confírmalo al abrir cada opción o en los enlaces de Booking/Airbnb de abajo, que sí van con {query.adults}.</p>}
          {results.slice(0, 15).map(offer => (
            <div key={offer.id} className="border-t border-line pt-3">
              {offer.image && <img src={offer.image} alt="" loading="lazy" className="mb-2 h-36 w-full rounded-2xl object-cover" />}
              <p className="font-bold">{offer.name}: {euro(offer.price)} <span className="font-normal">total estancia</span></p>
              <p className="text-sm text-muted">
                {euro(offer.price / query.adults)} por persona
                {offer.pricePerNight ? ` · ${euro(offer.pricePerNight)} por noche` : ''}
                {offer.rating ? ` · ★ ${offer.rating}` : ''}
                {offer.reviews ? ` (${offer.reviews} reseñas)` : ''}
                {offer.type ? ` · ${offer.type}` : ''}
              </p>
              {offer.address && <p className="text-sm text-muted">{offer.address}</p>}
              <p className="text-sm">
                {offer.freeCancellation ? '✅ Cancelación gratis' : '⚠️ Cancelación gratis no confirmada'}
                {hasKitchen(offer) ? ' · 🍳 Cocina' : ''}
              </p>
              {(offer.amenities ?? []).length > 0 && (
                <p className="text-sm text-muted">{(offer.amenities ?? []).slice(0, 6).join(' · ')}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-3">
                <button onClick={() => save(offer)} className={button}>Guardar en el viaje</button>
                {offer.link && <a href={offer.link} target="_blank" rel="noreferrer" className={secondary}>Ver opción</a>}
              </div>
            </div>
          ))}
          {links && (
            <p className="flex flex-wrap gap-3">Buscar fuera: {links.map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noreferrer" className="text-sea underline">{name}</a>
            ))}</p>
          )}
        </section>
      )}
    </>
  )
}

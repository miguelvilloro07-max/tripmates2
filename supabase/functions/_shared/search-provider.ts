export type JsonRecord = Record<string, unknown>

export type FlightSegment = {
  departure: string
  departureAt: string
  arrival: string
  arrivalAt: string
  carrier: string
  flightNumber: string
}

export type FlightOffer = {
  id: string
  price: number
  currency: string
  seats: number | null
  ticketingDate: string | null
  link: string | null
  itineraries: { duration: string; segments: FlightSegment[] }[]
}

export type HotelOffer = {
  id: string
  hotelId: string
  name: string
  rating: string | null
  reviews: string | null
  address: string | null
  price: number
  pricePerNight: number | null
  currency: string
  room: string | null
  board: string | null
  cancellation: string | null
  freeCancellation: boolean
  type: string | null
  amenities: string[]
  image: string | null
  guestsSearched: number
  link: string | null
}

export type ActivityOffer = {
  name: string
  link: string
  address: string
  hours: string
  lat: string
  lon: string
  rating: string
  reviews: string
}

type SearchHandler = (body: JsonRecord) => Promise<unknown[]>

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function record(value: unknown): JsonRecord {
  return isRecord(value) ? value : {}
}

function text(value: unknown) {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function positiveNumber(value: unknown) {
  const parsed = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''))
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function providerMessage(payload: unknown) {
  const data = record(payload)
  const error = record(data.error)
  return text(error.message) || text(data.error) || text(data.message) || 'El proveedor rechazó la búsqueda.'
}

export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

const corsHeaders = (origin: string | null) => {
  const allowed = new Set([
    'https://miguelvilloro07-max.github.io',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ])
  return {
    'Access-Control-Allow-Origin': !origin || allowed.has(origin) ? origin ?? '*' : 'https://miguelvilloro07-max.github.io',
    'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
    Vary: 'Origin',
  }
}

function response(body: JsonRecord, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), { status, headers })
}

async function memberOfTrip(request: Request, tripId: string) {
  const base = Deno.env.get('SUPABASE_URL')
  const auth = request.headers.get('authorization')
  const key = request.headers.get('apikey')
  if (!base || !auth || !key) return false

  const headers = { apikey: key, authorization: auth }
  const userResponse = await fetch(`${base}/auth/v1/user`, { headers })
  if (!userResponse.ok) return false
  const userId = text(record(await userResponse.json()).id)
  if (!userId) return false

  const membershipUrl = new URL(`${base}/rest/v1/trip_members`)
  membershipUrl.searchParams.set('select', 'trip_id')
  membershipUrl.searchParams.set('trip_id', `eq.${tripId}`)
  membershipUrl.searchParams.set('user_id', `eq.${userId}`)
  const membershipResponse = await fetch(membershipUrl, { headers })
  return membershipResponse.ok && list(await membershipResponse.json()).length > 0
}

export async function searchProviderGet(params: Record<string, string>) {
  const apiKey = Deno.env.get('SERPAPI_API_KEY')
  if (!apiKey) throw new Error('Falta configurar SERPAPI_API_KEY en los secretos de Supabase.')
  const url = new URL('https://serpapi.com/search.json')
  for (const [key, value] of Object.entries({ ...params, api_key: apiKey })) {
    if (value) url.searchParams.set(key, value)
  }
  const result = await fetch(url)
  const payload: unknown = await result.json().catch(() => null)
  if (!result.ok || record(payload).error) throw new Error(`El proveedor de búsqueda: ${providerMessage(payload)}`)
  return payload
}

export async function handleProviderSearch(request: Request, search: SearchHandler) {
  const headers = corsHeaders(request.headers.get('origin'))
  if (request.method === 'OPTIONS') return new Response('ok', { headers })
  if (request.method !== 'POST') return response({ error: 'Método no permitido.' }, 405, headers)

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return response({ error: 'El cuerpo de la búsqueda no es JSON válido.' }, 400, headers)
  }
  if (!isRecord(body) || !/^[0-9a-f-]{36}$/i.test(text(body.tripId))) {
    return response({ error: 'Falta un viaje válido para esta búsqueda.' }, 400, headers)
  }

  try {
    if (!await memberOfTrip(request, text(body.tripId))) {
      return response({ error: 'Inicia sesión con una cuenta que participe en este viaje.' }, 403, headers)
    }
    return response({ results: await search(body) }, 200, headers)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo completar la búsqueda.'
    return response({ error: message }, 502, headers)
  }
}

function duration(minutes: unknown) {
  const total = positiveNumber(minutes)
  if (!total) return ''
  const hours = Math.floor(total / 60)
  const remainder = total % 60
  return `PT${hours ? `${hours}H` : ''}${remainder ? `${remainder}M` : ''}` || 'PT0M'
}

function validUrl(value: unknown) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? value : null
  } catch {
    return null
  }
}

function mapSegments(value: unknown): FlightSegment[] {
  return list(value).map(segmentValue => {
    const segment = record(segmentValue)
    const departure = record(segment.departure_airport)
    const arrival = record(segment.arrival_airport)
    const airline = text(segment.airline)
    return {
      departure: text(departure.id),
      departureAt: text(departure.time),
      arrival: text(arrival.id),
      arrivalAt: text(arrival.time),
      carrier: airline,
      flightNumber: text(segment.flight_number) || airline,
    }
  }).filter(segment => segment.departure && segment.arrival)
}

export function mapFlightOffers(payload: unknown, adults: number, maxPrice?: number): FlightOffer[] {
  const data = record(payload)
  return [...list(data.best_flights), ...list(data.other_flights)].flatMap((value, index) => {
    const offer = record(value)
    const totalPrice = positiveNumber(offer.price)
    const outbound = mapSegments(offer.flights)
    if (!totalPrice || outbound.length === 0 || (maxPrice && totalPrice / adults > maxPrice)) return []
    const itineraries = [{ duration: duration(offer.total_duration), segments: outbound }]
    const returning = mapSegments(offer.return_flights)
    if (returning.length > 0) itineraries.push({ duration: duration(offer.return_duration), segments: returning })
    return [{
      id: text(offer.departure_token) || `flight-${index}-${outbound[0].departureAt}`,
      price: totalPrice / adults,
      currency: 'EUR',
      seats: null,
      ticketingDate: null,
      link: validUrl(offer.link),
      itineraries,
    }]
  })
}

export function mapHotelOffers(payload: unknown, guestsSearched = 2): HotelOffer[] {
  return list(record(payload).properties).flatMap((value, index) => {
    const hotel = record(value)
    const priceInfo = record(hotel.total_rate)
    const price = positiveNumber(priceInfo.extracted_lowest)
      ?? positiveNumber(priceInfo.lowest)
    const name = text(hotel.name)
    if (!price || !name) return []

    const nightly = record(hotel.rate_per_night)
    const offers = list(hotel.prices).map(record)
    const freeCancellation = hotel.free_cancellation === true
      || offers.some(offer => offer.free_cancellation === true)
    const amenities = list(hotel.amenities)
      .map(item => text(record(item).name || item))
      .filter(Boolean)
    const firstImage = record(list(hotel.images)[0])
    const location = record(hotel.gps_coordinates)
    const addressText = [text(hotel.address), text(hotel.neighborhood), text(hotel.city)].filter(Boolean).join(', ')
    const coordinates = typeof location.latitude === 'number' && typeof location.longitude === 'number'
      ? `${location.latitude}, ${location.longitude}`
      : ''
    return [{
      id: text(hotel.property_token) || `hotel-${index}-${name}`,
      hotelId: text(hotel.property_token) || `hotel-${index}`,
      name,
      rating: text(hotel.overall_rating) || null,
      reviews: text(hotel.reviews) || null,
      address: addressText || coordinates || null,
      price,
      pricePerNight: positiveNumber(nightly.extracted_lowest) ?? positiveNumber(nightly.lowest),
      currency: 'EUR',
      room: text(hotel.hotel_class) || null,
      board: null,
      cancellation: freeCancellation ? 'Cancelación gratis' : null,
      freeCancellation,
      type: text(hotel.type) || null,
      amenities,
      image: validUrl(firstImage.thumbnail) ?? validUrl(firstImage.original_image),
      guestsSearched,
      link: validUrl(hotel.link),
    }]
  }).sort((a, b) => a.price - b.price)
}

export function mapActivityOffers(payload: unknown): ActivityOffer[] {
  return list(record(payload).local_results).flatMap(value => {
    const place = record(value)
    const name = text(place.title)
    if (!name) return []
    const coordinates = record(place.gps_coordinates)
    const address = text(place.address)
    const query = [name, address].filter(Boolean).join(', ')
    const link = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
    const hoursValue = place.hours
    const hours = typeof hoursValue === 'string' ? hoursValue
      : Array.isArray(hoursValue) ? hoursValue.map(text).filter(Boolean).join(' · ')
      : text(place.open_state)
    return [{
      name,
      link,
      address,
      hours,
      lat: text(coordinates.latitude),
      lon: text(coordinates.longitude),
      rating: text(place.rating),
      reviews: text(place.reviews),
    }]
  })
}

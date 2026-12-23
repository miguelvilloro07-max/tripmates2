export type JsonRecord = Record<string, unknown>
type SearchHandler = (token: string, baseUrl: string, body: JsonRecord) => Promise<unknown[]>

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
  itineraries: { duration: string; segments: FlightSegment[] }[]
}

export type HotelOffer = {
  id: string
  hotelId: string
  name: string
  rating: string | null
  address: string | null
  price: number
  currency: string
  room: string | null
  board: string | null
  cancellation: string | null
}

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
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
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function providerMessage(payload: unknown) {
  const errors = list(record(payload).errors)
  const first = record(errors[0])
  return text(first.detail) || text(first.title) || 'El proveedor rechazó la búsqueda.'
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
  const user = record(await userResponse.json())
  const userId = text(user.id)
  if (!userId) return false

  const membershipUrl = new URL(`${base}/rest/v1/trip_members`)
  membershipUrl.searchParams.set('select', 'trip_id')
  membershipUrl.searchParams.set('trip_id', `eq.${tripId}`)
  membershipUrl.searchParams.set('user_id', `eq.${userId}`)
  const membershipResponse = await fetch(membershipUrl, { headers })
  if (!membershipResponse.ok) return false
  return list(await membershipResponse.json()).length > 0
}

async function accessToken(baseUrl: string) {
  const clientId = Deno.env.get('AMADEUS_CLIENT_ID')
  const clientSecret = Deno.env.get('AMADEUS_CLIENT_SECRET')
  if (!clientId || !clientSecret) throw new Error('Amadeus no está configurado en los secretos de Supabase.')

  const form = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
  })
  const result = await fetch(`${baseUrl}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  })
  const payload: unknown = await result.json().catch(() => null)
  if (!result.ok) throw new Error(`Amadeus no autorizó la búsqueda: ${providerMessage(payload)}`)
  const token = text(record(payload).access_token)
  if (!token) throw new Error('Amadeus devolvió una respuesta de autenticación no válida.')
  return token
}

export async function amadeusGet(token: string, baseUrl: string, path: string, params: Record<string, string>) {
  const url = new URL(path, `${baseUrl}/`)
  for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, value)
  const result = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  const payload: unknown = await result.json().catch(() => null)
  if (!result.ok) throw new Error(`Amadeus: ${providerMessage(payload)}`)
  return payload
}

export async function handleAmadeusSearch(request: Request, search: SearchHandler) {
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
    const configuredUrl = Deno.env.get('AMADEUS_BASE_URL') || 'https://test.api.amadeus.com'
    if (!['https://test.api.amadeus.com', 'https://api.amadeus.com'].includes(configuredUrl)) {
      return response({ error: 'AMADEUS_BASE_URL debe apuntar al entorno de pruebas o producción de Amadeus.' }, 500, headers)
    }
    const token = await accessToken(configuredUrl)
    const results = await search(token, configuredUrl, body)
    return response({ results }, 200, headers)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo completar la búsqueda.'
    return response({ error: message }, 502, headers)
  }
}

export function mapFlightOffers(payload: unknown): FlightOffer[] {
  return list(record(payload).data).flatMap(value => {
    const offer = record(value)
    const id = text(offer.id)
    const price = positiveNumber(record(offer.price).total)
    if (!id || !price) return []

    const itineraries = list(offer.itineraries).map(value => {
      const itinerary = record(value)
      const segments = list(itinerary.segments).map(value => {
        const segment = record(value)
        const departure = record(segment.departure)
        const arrival = record(segment.arrival)
        const carrier = text(segment.carrierCode)
        return {
          departure: text(departure.iataCode),
          departureAt: text(departure.at),
          arrival: text(arrival.iataCode),
          arrivalAt: text(arrival.at),
          carrier,
          flightNumber: `${carrier}${text(segment.number)}`,
        }
      }).filter(segment => segment.departure && segment.arrival)
      return { duration: text(itinerary.duration), segments }
    }).filter(itinerary => itinerary.segments.length > 0)
    if (!itineraries.length) return []

    return [{
      id,
      price,
      currency: text(record(offer.price).currency) || 'EUR',
      seats: positiveNumber(offer.numberOfBookableSeats),
      ticketingDate: text(offer.lastTicketingDate) || null,
      itineraries,
    }]
  })
}

export function mapHotelOffers(payload: unknown): HotelOffer[] {
  return list(record(payload).data).flatMap(value => {
    const hotelPayload = record(value)
    const hotel = record(hotelPayload.hotel)
    const offers = list(hotelPayload.offers).map(record)
      .map(offer => ({ offer, amount: positiveNumber(record(offer.price).total) }))
      .filter((entry): entry is { offer: JsonRecord; amount: number } => entry.amount !== null)
      .sort((a, b) => a.amount - b.amount)
    const cheapest = offers[0]
    const hotelId = text(hotel.hotelId)
    const name = text(hotel.name)
    if (!cheapest || !hotelId || !name) return []

    const address = record(hotel.address)
    const lines = list(address.lines).map(text).filter(Boolean)
    const room = record(cheapest.offer.room)
    const roomDescription = record(room.description)
    const policies = record(cheapest.offer.policies)
    const cancellation = record(policies.cancellation)
    const cancellationDescription = record(cancellation.description)
    return [{
      id: text(cheapest.offer.id) || hotelId,
      hotelId,
      name,
      rating: text(hotel.rating) || null,
      address: lines.join(', ') || text(address.cityName) || null,
      price: cheapest.amount,
      currency: text(record(cheapest.offer.price).currency) || 'EUR',
      room: text(roomDescription.text) || text(record(room.typeEstimated).category) || null,
      board: text(cheapest.offer.boardType) || null,
      cancellation: text(cancellationDescription.text) || null,
    }]
  }).sort((a, b) => a.price - b.price)
}

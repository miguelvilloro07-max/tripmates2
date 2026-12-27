import { supabase } from './supabase'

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
  reviews?: string | null
  address: string | null
  price: number
  pricePerNight?: number | null
  currency: string
  room: string | null
  board: string | null
  cancellation: string | null
  freeCancellation?: boolean
  type?: string | null
  amenities?: string[]
  image?: string | null
  guestsSearched?: number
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFlightSegment(value: unknown): value is FlightSegment {
  return isRecord(value) && typeof value.departure === 'string'
    && typeof value.departureAt === 'string' && typeof value.arrival === 'string'
    && typeof value.arrivalAt === 'string' && typeof value.carrier === 'string'
    && typeof value.flightNumber === 'string'
}

function isFlightOffer(value: unknown): value is FlightOffer {
  return isRecord(value) && typeof value.id === 'string'
    && typeof value.price === 'number' && typeof value.currency === 'string'
    && (value.link === null || typeof value.link === 'string')
    && Array.isArray(value.itineraries)
    && value.itineraries.length > 0
    && value.itineraries.every(itinerary => isRecord(itinerary)
      && typeof itinerary.duration === 'string'
      && Array.isArray(itinerary.segments)
      && itinerary.segments.length > 0
      && itinerary.segments.every(isFlightSegment))
}

function isHotelOffer(value: unknown): value is HotelOffer {
  return isRecord(value) && typeof value.id === 'string'
    && typeof value.hotelId === 'string' && typeof value.name === 'string'
    && typeof value.price === 'number' && typeof value.currency === 'string'
    && (value.link === null || typeof value.link === 'string')
}

function isActivityOffer(value: unknown): value is ActivityOffer {
  return isRecord(value) && typeof value.name === 'string'
    && typeof value.link === 'string' && typeof value.address === 'string'
    && typeof value.hours === 'string' && typeof value.lat === 'string'
    && typeof value.lon === 'string' && typeof value.rating === 'string'
    && typeof value.reviews === 'string'
}

async function responseError(error: Error) {
  if (!isRecord(error) || !(error.context instanceof Response)) return error.message
  try {
    const body: unknown = await error.context.clone().json()
    if (isRecord(body) && typeof body.error === 'string') return body.error
  } catch {
    return error.message
  }
  return error.message
}

async function invoke<T>(
  functionName: string,
  body: Record<string, unknown>,
  isItem: (value: unknown) => value is T,
) {
  const { data, error } = await supabase.functions.invoke(functionName, { body })
  if (error) throw new Error(await responseError(error))
  if (!isRecord(data) || !Array.isArray(data.results)) throw new Error('El servicio de búsqueda devolvió una respuesta no válida.')
  if (!data.results.every(isItem)) throw new Error('El servicio devolvió resultados incompletos.')
  return data.results
}

export function searchFlights(input: {
  tripId: string
  origin: string
  destination: string
  departureDate: string
  returnDate: string
  adults: number
  maxPrice?: number
  nonStop: boolean
}) {
  return invoke('search-flights', input, isFlightOffer)
}

export function searchStays(input: {
  tripId: string
  city: string
  checkInDate: string
  checkOutDate: string
  adults: number
  bedrooms?: number
  vacationRentals?: boolean
  freeCancellation?: boolean
  onlyFreeCancellation?: boolean
  sort?: 'price' | 'rating' | 'reviews'
}) {
  return invoke('search-stays', input, isHotelOffer)
}

export function searchActivities(input: { tripId: string; city: string; category: string }) {
  return invoke('search-activities', input, isActivityOffer)
}

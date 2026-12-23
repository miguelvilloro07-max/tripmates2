import { handleProviderSearch, isValidDate, mapFlightOffers, searchProviderGet } from '../_shared/search-provider.ts'

Deno.serve(request => handleProviderSearch(request, async body => {
  const origin = String(body.origin ?? '').trim().toUpperCase()
  const destination = String(body.destination ?? '').trim().toUpperCase()
  const adults = Number(body.adults)
  const departureDate = body.departureDate
  const returnDate = body.returnDate
  const maxPrice = body.maxPrice ? Number(body.maxPrice) : undefined
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination)) throw new Error('El origen y el destino deben ser códigos IATA de tres letras.')
  if (!isValidDate(departureDate) || !isValidDate(returnDate) || returnDate < departureDate) throw new Error('Las fechas del viaje no son válidas.')
  if (!Number.isInteger(adults) || adults < 1 || adults > 9) throw new Error('El número de pasajeros debe estar entre 1 y 9.')
  if (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice <= 0)) throw new Error('El precio máximo no es válido.')

  const params: Record<string, string> = {
    engine: 'google_flights',
    departure_id: origin,
    arrival_id: destination,
    outbound_date: departureDate,
    return_date: returnDate,
    adults: String(adults),
    currency: 'EUR',
    hl: 'es',
    gl: 'es',
    type: '1',
  }
  if (body.nonStop === true) params.stops = '0'
  const result = await searchProviderGet(params)
  return mapFlightOffers(result, adults, maxPrice)
}))

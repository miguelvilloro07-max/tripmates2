import { amadeusGet, handleAmadeusSearch, isValidDate, mapFlightOffers } from '../_shared/amadeus.ts'

Deno.serve(request => handleAmadeusSearch(request, async (token, baseUrl, body) => {
  const origin = String(body.origin ?? '').toUpperCase()
  const destination = String(body.destination ?? '').toUpperCase()
  const adults = Number(body.adults)
  const departureDate = body.departureDate
  const returnDate = body.returnDate
  const maxPrice = body.maxPrice ? Number(body.maxPrice) : undefined
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination)) throw new Error('El origen y el destino deben ser códigos IATA de tres letras.')
  if (!isValidDate(departureDate) || !isValidDate(returnDate) || returnDate < departureDate) throw new Error('Las fechas del viaje no son válidas.')
  if (!Number.isInteger(adults) || adults < 1 || adults > 9) throw new Error('El número de pasajeros debe estar entre 1 y 9.')
  if (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice <= 0)) throw new Error('El precio máximo no es válido.')

  const params: Record<string, string> = {
    originLocationCode: origin,
    destinationLocationCode: destination,
    departureDate,
    returnDate,
    adults: String(adults),
    currencyCode: 'EUR',
    max: '30',
  }
  if (body.nonStop === true) params.nonStop = 'true'
  if (maxPrice) params.maxPrice = String(Math.round(maxPrice))
  const result = await amadeusGet(token, baseUrl, '/v2/shopping/flight-offers', params)
  return mapFlightOffers(result)
}))

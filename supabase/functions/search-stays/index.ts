import { amadeusGet, handleAmadeusSearch, isRecord, isValidDate, mapHotelOffers } from '../_shared/amadeus.ts'

Deno.serve(request => handleAmadeusSearch(request, async (token, baseUrl, body) => {
  const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : ''
  const adults = Number(body.adults)
  const checkInDate = body.checkInDate
  const checkOutDate = body.checkOutDate
  if (city.length < 2) throw new Error('Escribe una ciudad de al menos dos caracteres.')
  if (!isValidDate(checkInDate) || !isValidDate(checkOutDate) || checkOutDate <= checkInDate) throw new Error('Las fechas del alojamiento no son válidas.')
  if (!Number.isInteger(adults) || adults < 1 || adults > 9) throw new Error('El número de adultos debe estar entre 1 y 9.')

  const locationPayload = await amadeusGet(token, baseUrl, '/v1/reference-data/locations', {
    subType: 'CITY',
    keyword: city,
    'page[limit]': '5',
  })
  const locationData: unknown = isRecord(locationPayload) ? locationPayload.data : null
  const locations: unknown[] = Array.isArray(locationData) ? locationData : []
  const cityMatch = locations.find(value => isRecord(value) && typeof value.iataCode === 'string')
  const cityCode = isRecord(cityMatch) ? String(cityMatch.iataCode) : ''
  if (!/^[A-Z]{3}$/i.test(cityCode)) throw new Error(`Amadeus no encontró un código de ciudad para «${city}».`)

  const hotelsPayload = await amadeusGet(token, baseUrl, '/v1/reference-data/locations/hotels/by-city', {
    cityCode,
    radius: '10',
    radiusUnit: 'KM',
    hotelSource: 'ALL',
  })
  const hotelData = isRecord(hotelsPayload) && Array.isArray(hotelsPayload.data) ? hotelsPayload.data : []
  const hotelIds = hotelData
    .filter(isRecord)
    .map(hotel => hotel.hotelId)
    .filter((id): id is string => typeof id === 'string' && /^[A-Z0-9]{5,10}$/i.test(id))
    .slice(0, 20)
  if (hotelIds.length === 0) return []

  const offersPayload = await amadeusGet(token, baseUrl, '/v3/shopping/hotel-offers', {
    hotelIds: hotelIds.join(','),
    adults: String(adults),
    checkInDate,
    checkOutDate,
    roomQuantity: '1',
    currency: 'EUR',
  })
  return mapHotelOffers(offersPayload)
}))

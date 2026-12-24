import { handleProviderSearch, isValidDate, mapHotelOffers, searchProviderGet } from '../_shared/search-provider.ts'

Deno.serve(request => handleProviderSearch(request, async body => {
  const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : ''
  const adults = Number(body.adults)
  const rooms = Number(body.rooms ?? 1)
  const checkInDate = body.checkInDate
  const checkOutDate = body.checkOutDate
  if (city.length < 2) throw new Error('Escribe una ciudad de al menos dos caracteres.')
  if (!isValidDate(checkInDate) || !isValidDate(checkOutDate) || checkOutDate <= checkInDate) throw new Error('Las fechas del alojamiento no son válidas.')
  if (!Number.isInteger(adults) || adults < 1 || adults > 20) throw new Error('El número de adultos debe estar entre 1 y 20.')
  if (!Number.isInteger(rooms) || rooms < 1 || rooms > 10) throw new Error('El número de habitaciones debe estar entre 1 y 10.')

  const result = await searchProviderGet({
    engine: 'google_hotels',
    q: city,
    check_in_date: checkInDate,
    check_out_date: checkOutDate,
    adults: String(adults),
    currency: 'EUR',
    hl: 'es',
    gl: 'es',
  })
  return mapHotelOffers(result)
}))

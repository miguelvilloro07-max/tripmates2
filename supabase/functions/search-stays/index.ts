import { handleProviderSearch, isValidDate, mapHotelOffers, searchProviderGet } from '../_shared/search-provider.ts'

const sortBy: Record<string, string> = { price: '3', rating: '8', reviews: '13' }

Deno.serve(request => handleProviderSearch(request, async body => {
  const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : ''
  const adults = Number(body.adults)
  const bedrooms = Number(body.bedrooms ?? 0)
  const checkInDate = body.checkInDate
  const checkOutDate = body.checkOutDate
  const vacationRentals = body.vacationRentals === true
  const freeCancellation = body.freeCancellation === true
  const sort = typeof body.sort === 'string' ? sortBy[body.sort] : undefined
  if (city.length < 2) throw new Error('Escribe una ciudad de al menos dos caracteres.')
  if (!isValidDate(checkInDate) || !isValidDate(checkOutDate) || checkOutDate <= checkInDate) throw new Error('Las fechas del alojamiento no son válidas.')
  if (!Number.isInteger(adults) || adults < 1 || adults > 20) throw new Error('El número de adultos debe estar entre 1 y 20.')
  if (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 10) throw new Error('El número de dormitorios debe estar entre 0 y 10.')

  const result = await searchProviderGet({
    engine: 'google_hotels',
    q: city,
    check_in_date: checkInDate,
    check_out_date: checkOutDate,
    // Google Hotels no acepta más de 6 huéspedes por búsqueda.
    adults: String(Math.min(adults, 6)),
    currency: 'EUR',
    hl: 'es',
    gl: 'es',
    ...(sort ? { sort_by: sort } : {}),
    // free_cancellation no existe en alquileres vacacionales; bedrooms solo existe ahí.
    ...(vacationRentals
      ? { vacation_rentals: 'true', ...(bedrooms > 0 ? { bedrooms: String(bedrooms) } : {}) }
      : freeCancellation ? { free_cancellation: 'true' } : {}),
  })
  const offers = mapHotelOffers(result, Math.min(adults, 6))
  return body.onlyFreeCancellation === true ? offers.filter(offer => offer.freeCancellation) : offers
}))

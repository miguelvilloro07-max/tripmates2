import { handleProviderSearch, mapActivityOffers, searchProviderGet } from '../_shared/search-provider.ts'

Deno.serve(request => handleProviderSearch(request, async body => {
  const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : ''
  const category = typeof body.category === 'string' ? body.category.trim().slice(0, 80) : ''
  if (city.length < 2) throw new Error('Escribe una ciudad de al menos dos caracteres.')
  if (category.length < 2) throw new Error('Selecciona una categoría para buscar.')

  const result = await searchProviderGet({
    engine: 'google_maps',
    type: 'search',
    q: `${category} en ${city}`,
    hl: 'es',
    gl: 'es',
  })
  return mapActivityOffers(result)
}))

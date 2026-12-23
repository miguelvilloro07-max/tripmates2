// Nominatim: https://operations.osmfoundation.org/policies/nominatim/
// Máx. 1 petición/s entre TODOS los usuarios, solo al pulsar Buscar, sin autocompletar y citando OSM.
// Overpass: servidores compartidos y a menudo saturados. No añadir búsquedas automáticas.
export const categories = {
  Museos: '["tourism"="museum"]',
  Monumentos: '["historic"~"^(monument|castle|memorial|ruins)$"]',
  Miradores: '["tourism"="viewpoint"]',
  Parques: '["leisure"="park"]',
  Playas: '["natural"="beach"]',
  Restaurantes: '["amenity"="restaurant"]',
  'Bares y pubs': '["amenity"~"^(bar|pub)$"]',
  Discotecas: '["amenity"="nightclub"]',
}
export type Category = keyof typeof categories
export type Place = { name: string; link: string; address: string; hours: string; lat: string; lon: string }

const cache = new Map<string, { area: string; places: Place[] }>()
let last = 0

export async function locate(q: string) {
  await new Promise(r => setTimeout(r, Math.max(0, last + 1100 - Date.now())))
  last = Date.now()
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: 'jsonv2', limit: '1' })}`, { signal: AbortSignal.timeout(15000) })
  const [hit] = res.ok ? await res.json() : []
  return hit as { lat: string; lon: string; display_name: string } | undefined
}

export async function searchPlaces(city: string, category: Category) {
  const key = `${city.toLowerCase()}|${category}`
  const hit = cache.get(key)
  if (hit) return hit

  await new Promise(r => setTimeout(r, Math.max(0, last + 1100 - Date.now())))
  last = Date.now()
  const geo = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q: city, format: 'jsonv2', limit: '1', 'accept-language': 'es' })}`, { signal: AbortSignal.timeout(15000) })
  if (!geo.ok) throw new Error('El buscador de ciudades no responde.')
  const [where] = await geo.json()
  if (!where) throw new Error('No se encontró esa ciudad.')

  const query = `[out:json][timeout:25];nwr${categories[category]}["name"](around:6000,${where.lat},${where.lon});out center 30;`
  for (const url of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']) {
    try {
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(30000) })
      if (!res.ok) continue
      const json = await res.json()
      if (json.remark && !json.elements.length) continue
      const places: Place[] = json.elements.map((e: { type: string; id: number; tags: Record<string, string>; lat?: number; lon?: number; center?: { lat: number; lon: number } }) => ({
        lat: String(e.lat ?? e.center?.lat ?? ''), lon: String(e.lon ?? e.center?.lon ?? ''),
        name: e.tags.name,
        link: `https://www.openstreetmap.org/${e.type}/${e.id}`,
        address: [e.tags['addr:street'], e.tags['addr:housenumber']].filter(Boolean).join(' '),
        hours: e.tags.opening_hours ?? '',
      }))
      const result = { area: String(where.display_name), places }
      cache.set(key, result)
      return result
    } catch { /* probar el siguiente servidor */ }
  }
  throw new Error('Los servidores de OpenStreetMap están saturados. Inténtalo dentro de unos minutos.')
}

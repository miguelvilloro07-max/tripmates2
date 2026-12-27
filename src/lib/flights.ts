import type { Flight, Result } from '../../supabase/functions/flights/core'

export type Airport = [code: string, city: string, name: string, country: string]
export type Place = { label: string; codes: string[] }

const aliases: Record<string, string> = {
  londres: 'london', sevilla: 'seville', roma: 'rome', milan: 'milan', 'nueva york': 'new york', munich: 'munich', viena: 'vienna',
  praga: 'prague', lisboa: 'lisbon', florencia: 'florence', venecia: 'venice', napoles: 'naples', ginebra: 'geneva', bruselas: 'brussels',
  copenhague: 'copenhagen', estocolmo: 'stockholm', atenas: 'athens', varsovia: 'warsaw', estambul: 'istanbul', 'el cairo': 'cairo',
  marrakech: 'marrakech', tokio: 'tokyo', pekin: 'beijing', turin: 'turin', cracovia: 'krakow', edimburgo: 'edinburgh', berlin: 'berlin',
}
export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const cityName = (c: string) => c.split(/[(,]/)[0].trim()

export function suggestPlaces(list: Airport[], text: string): Place[] {
  const t = norm(text)
  if (t.length < 2) return []
  const q = Object.entries(aliases).find(([es]) => es.startsWith(t) && t.length > 3)?.[1] ?? t
  const countries = new Intl.DisplayNames(['es'], { type: 'region' })
  const found = list.filter(([code, city, name]) => code.toLowerCase() === t || norm(city).startsWith(q) || norm(name).includes(q))
    .sort((a, b) => Number(b[0].toLowerCase() === t) - Number(a[0].toLowerCase() === t) || Number(norm(cityName(b[1])) === q) - Number(norm(cityName(a[1])) === q))
  const groups = new Map<string, Airport[]>()
  for (const a of found) {
    const key = `${cityName(a[1])}|${a[3]}`
    if (norm(cityName(a[1])).startsWith(q)) groups.set(key, [...groups.get(key) ?? [], a])
  }
  const cities = [...groups].filter(([, a]) => a.length > 1).slice(0, 2).map(([key, a]) => {
    const codes = a.map(x => x[0]).slice(0, 7)
    return { label: `${key.split('|')[0]}, todos (${codes.join(', ')})`, codes }
  })
  return [...cities, ...found.slice(0, 8).map(([code, city, name, country]) => ({ label: `${code} · ${cityName(city)}, ${countries.of(country)} · ${name}`, codes: [code] }))]
}

let airports: Promise<Airport[]> | undefined
export const loadAirports = () => airports ??= fetch(`${import.meta.env.BASE_URL}airports.json`).then(r => r.json()).catch(() => { airports = undefined; return [] })

export const hours = (min: number) => `${Math.floor(min / 60)} h ${min % 60} min`
const when = (t: string) => `${t.slice(8, 10)}/${t.slice(5, 7)} ${t.slice(11, 16)}`
export const describe = (f: Flight) => {
  const first = f.legs[0], last = f.legs[f.legs.length - 1]
  const stops = f.legs.length - 1
  return {
    airlines: [...new Set(f.legs.map(l => l.airline))].join(' + '),
    from: `${first.from} ${first.fromName}`, to: `${last.to} ${last.toName}`,
    times: `${when(first.depart)} ${first.from} → ${when(last.arrive)} ${last.to}`,
    stops: stops ? `${stops} (${f.legs.slice(0, -1).map(l => l.to).join(', ')})` : 'directo',
    numbers: f.legs.map(l => l.number).join(', '),
  }
}

// El precio de Google es el total del viaje; en el viaje se guarda también por persona
export function toProposal(out: Flight, back: Flight, result: Result, adults: number) {
  const a = describe(out), b = describe(back)
  return {
    kind: 'flight', source: 'google', link: result.url.startsWith('https://') && result.url.length <= 2000 ? result.url : null,
    title: [...new Set(`${a.airlines} + ${b.airlines}`.split(' + '))].join(' + ').slice(0, 200),
    price: Math.round((back.price / adults) * 100) / 100,
    data: {
      salida: a.from, llegada: a.to, ida: a.times, vuelta: b.times,
      escalas: `ida ${a.stops}; vuelta ${b.stops}`, duracion: `ida ${hours(out.duration)}; vuelta ${hours(back.duration)}`,
      numeros: `${a.numbers} / ${b.numbers}`, total: `${back.price} € para ${adults} (dato de Google)`,
      equipaje: [...new Set([...out.bags, ...back.bags])].join('; ').slice(0, 300) || 'No informado',
      consulta: new Date(result.fetchedAt).toLocaleString('es'),
      vuelo: `${out.legs.map(l => l.number + l.depart).join()}|${back.legs.map(l => l.number + l.depart).join()}|${adults}`,
    },
  }
}

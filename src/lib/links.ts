// Solo construyen direcciones de búsqueda: no se consulta ni se copia ningún precio.
export type Search = { from: string; to: string; start: string; end: string; people: string; max: string; direct: boolean; rooms?: string }
export type SearchLink = [name: string, url: string]

export function flightLinks(s: Search): SearchLink[] {
  const [from, to] = [s.from.trim().toUpperCase(), s.to.trim().toUpperCase()]
  const short = (d: string) => d.slice(2).replaceAll('-', '')
  const filters = [s.direct && 'stops=0', s.max && `price=-${s.max}`].filter(Boolean).join(';')
  const q = `Flights from ${s.from} to ${s.to} on ${s.start} through ${s.end} for ${s.people} adults${s.direct ? ', nonstop' : ''}${s.max ? `, under EUR ${s.max} per person` : ''}`
  const links: SearchLink[] = [
    ['Google Flights', `https://www.google.com/travel/flights?hl=es&curr=EUR&q=${encodeURIComponent(q)}`],
    ['Skyscanner', `https://www.skyscanner.es/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${short(s.start)}/${short(s.end)}/?adultsv2=${s.people}${s.direct ? '&preferdirects=true' : ''}`],
    ['Kayak', `https://www.kayak.es/flights/${from}-${to}/${s.start}/${s.end}/${s.people}adults${filters ? `?fs=${filters}` : ''}`],
  ]
  return links
}

export function stayLinks(s: Search): SearchLink[] {
  const booking = new URLSearchParams({ ss: s.to, checkin: s.start, checkout: s.end, group_adults: s.people, group_children: '0', no_rooms: s.rooms ?? '1' })
  const airbnb = new URLSearchParams({ checkin: s.start, checkout: s.end, adults: s.people })
  const expedia = new URLSearchParams({ destination: s.to, startDate: s.start, endDate: s.end, adults: s.people, rooms: s.rooms ?? '1' })
  const links: SearchLink[] = [
    ['Booking', `https://www.booking.com/searchresults.es.html?${booking}`],
    ['Airbnb', `https://www.airbnb.es/s/${encodeURIComponent(s.to)}/homes?${airbnb}`],
    ['Expedia', `https://www.expedia.es/Hotel-Search?${expedia}`],
  ]
  return links
}

export function activityMapLink(city: string, category: string) {
  const query = `${category} in ${city}`.trim()
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

// Solo construyen direcciones de búsqueda: no se consulta ni se copia ningún precio.
export type Search = { from: string; to: string; start: string; end: string; people: string; max: string; direct: boolean }
const iata = (s: string) => /^[a-z]{3}$/i.test(s.trim())

export function flightLinks(s: Search) {
  const codes = iata(s.from) && iata(s.to)
  const [from, to] = [s.from.trim().toUpperCase(), s.to.trim().toUpperCase()]
  const short = (d: string) => d.slice(2).replaceAll('-', '')
  const filters = [s.direct && 'stops=0', s.max && `price=-${s.max}`].filter(Boolean).join(';')
  const q = `Flights from ${s.from} to ${s.to} on ${s.start} through ${s.end}${s.direct ? ' nonstop' : ''}`
  return [
    ['Google Flights', `https://www.google.com/travel/flights?hl=es&curr=EUR&q=${encodeURIComponent(q)}`],
    ['Skyscanner', codes
      ? `https://www.skyscanner.es/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${short(s.start)}/${short(s.end)}/?adultsv2=${s.people}${s.direct ? '&preferdirects=true' : ''}`
      : 'https://www.skyscanner.es/'],
    ['Kayak', codes
      ? `https://www.kayak.es/flights/${from}-${to}/${s.start}/${s.end}/${s.people}adults${filters ? `?fs=${filters}` : ''}`
      : 'https://www.kayak.es/flights'],
  ]
}

export function stayLinks(s: Search) {
  const booking = new URLSearchParams({ ss: s.to, checkin: s.start, checkout: s.end, group_adults: s.people, group_children: '0', no_rooms: '1' })
  const airbnb = new URLSearchParams({ checkin: s.start, checkout: s.end, adults: s.people })
  return [
    ['Booking', `https://www.booking.com/searchresults.es.html?${booking}`],
    ['Airbnb', `https://www.airbnb.es/s/${encodeURIComponent(s.to)}/homes?${airbnb}`],
  ]
}

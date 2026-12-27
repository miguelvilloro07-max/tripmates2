// Lógica de la función, sin dependencias para poder probarla
export type Leg = { from: string; fromName: string; to: string; toName: string; depart: string; arrive: string; airline: string; number: string }
export type Flight = { price: number; duration: number; legs: Leg[]; bags: string[]; token?: string }
export type Result = { flights: Flight[]; url: string; fetchedAt: string; cached?: boolean }
export type Deps = {
  user(token: string): Promise<string | null>
  cached(key: string): Promise<Result | null>
  store(key: string, result: Result): Promise<void>
  take(user: string): Promise<string>
  search(query: Record<string, string>): Promise<{ status: number; json: any }>
}

const codes = (v: unknown) => Array.isArray(v) && v.length > 0 && v.length <= 7 && v.every(c => /^[A-Z]{3}$/.test(c))
const date = (v: unknown) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v)
const int = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max

export function toQuery(b: any): Record<string, string> | null {
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  if (!codes(b?.from) || !codes(b.to) || !date(b.out) || !date(b.back) || b.out < yesterday || b.back < b.out || !int(b.adults, 1, 9)) return null
  const q: Record<string, string> = {
    engine: 'google_flights', type: '1', currency: 'EUR', hl: 'es', gl: 'es',
    departure_id: [...b.from].sort().join(','), arrival_id: [...b.to].sort().join(','),
    outbound_date: b.out, return_date: b.back, adults: String(b.adults),
  }
  if (int(b.max, 1, 100000)) q.max_price = String(b.max)
  if (b.direct === true) q.stops = '1'
  for (const [name, range] of [['outbound_times', b.outTimes], ['return_times', b.backTimes]]) {
    if (Array.isArray(range) && int(range[0], 0, 23) && int(range[1], range[0], 23) && !(range[0] === 0 && range[1] === 23)) q[name] = range.join(',')
  }
  if (typeof b.token === 'string' && b.token.length < 4000) q.departure_token = b.token
  return q
}

export function simplify(json: any): Flight[] {
  return [...(json.best_flights ?? []), ...(json.other_flights ?? [])]
    .filter(f => typeof f.price === 'number' && f.flights?.length)
    .map(f => ({
      price: f.price, duration: f.total_duration, token: f.departure_token,
      bags: (f.extensions ?? []).filter((e: string) => /equipaje|maleta|bag/i.test(e)),
      legs: f.flights.map((l: any) => ({
        from: l.departure_airport.id, fromName: l.departure_airport.name, depart: l.departure_airport.time,
        to: l.arrival_airport.id, toName: l.arrival_airport.name, arrive: l.arrival_airport.time,
        airline: l.airline, number: l.flight_number,
      })),
    }))
}

const headers = {
  'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json',
}
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers })
const limits: Record<string, string> = {
  user: 'Has llegado a tu límite de 12 búsquedas en 24 horas.',
  hour: 'El grupo ha hecho demasiadas búsquedas esta hora. Prueba más tarde.',
  month: 'Se ha agotado la cuota de búsquedas de este mes.',
}

export async function handle(req: Request, deps: Deps) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  try {
    const user = await deps.user(req.headers.get('Authorization')?.replace('Bearer ', '') ?? '')
    if (!user) return reply(401, { error: 'Inicia sesión para buscar vuelos.' })
    const query = toQuery(await req.json().catch(() => null))
    if (!query) return reply(400, { error: 'Revisa aeropuertos, fechas y pasajeros.' })
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(query)))
    const key = Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('')
    const hit = await deps.cached(key)
    if (hit) return reply(200, { ...hit, cached: true })
    const allowed = await deps.take(user)
    if (allowed !== 'ok') return reply(429, { error: limits[allowed] ?? 'Límite alcanzado.' })
    const { status, json } = await deps.search(query)
    if (status === 429) return reply(429, { error: 'SerpApi indica que la cuota gratuita está agotada.' })
    // "sin resultados" llega como error con estado 200
    const empty = status === 200 && /hasn't returned any results/i.test(json?.error ?? '')
    if (status !== 200 || (json.error && !empty)) {
      console.error('SerpApi', status, json?.error)
      return reply(502, { error: 'El buscador no responde. Revisa la clave o inténtalo más tarde.' })
    }
    const result: Result = { flights: simplify(json), url: json.search_metadata?.google_flights_url ?? '', fetchedAt: new Date().toISOString() }
    await deps.store(key, result)
    return reply(200, result)
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'Error en la función. ¿Has ejecutado fase9.sql?' })
  }
}

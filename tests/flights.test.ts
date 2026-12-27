import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handle, toQuery, type Deps, type Result } from '../supabase/functions/flights/core.ts'
import { suggestPlaces, toProposal } from '../src/lib/flights.ts'

const body = { from: ['MAD', 'ZAZ'], to: ['FCO'], out: '2099-01-02', back: '2099-01-05', adults: 2, direct: true, max: 300, outTimes: [8, 18], backTimes: [0, 23] }
const leg = { airline: 'X', flight_number: 'X 1', departure_airport: { id: 'MAD', name: 'M', time: '2099-01-02 10:00' }, arrival_airport: { id: 'FCO', name: 'F', time: '2099-01-02 12:30' } }
const json = { best_flights: [{ price: 201, total_duration: 150, flights: [leg], departure_token: 't' }], other_flights: [{ flights: [leg] }] }

function run(over: Partial<Deps> = {}, b: unknown = body) {
  let used = 0
  const deps: Deps = {
    user: async () => 'u', cached: async () => null, store: async () => {}, take: async () => { used++; return 'ok' },
    search: async () => ({ status: 200, json }), ...over,
  }
  return handle(new Request('http://x', { method: 'POST', body: JSON.stringify(b) }), deps).then(async r => ({ status: r.status, body: await r.json() as any, used }))
}

test('parámetros para SerpApi', () => {
  const q = toQuery(body)!
  assert.deepEqual([q.departure_id, q.stops, q.max_price, q.outbound_times, q.return_times], ['MAD,ZAZ', '1', '300', '8,18', undefined])
  assert.equal(toQuery({ ...body, from: ['xx'] }), null)
})
test('sesión, caché y límites', async () => {
  assert.equal((await run({ user: async () => null })).status, 401)
  const hit = await run({ cached: async () => ({ flights: [], url: '', fetchedAt: '2026-01-01' }) })
  assert.deepEqual([hit.used, hit.body.cached], [0, true])
  assert.equal((await run({ take: async () => 'user' })).status, 429)
  assert.equal((await run({ search: async () => ({ status: 429, json: {} }) })).status, 429)
  const empty = await run({ search: async () => ({ status: 200, json: { error: "Google Flights hasn't returned any results for this query." } }) })
  assert.deepEqual(empty.body.flights, [])
})
test('solo devuelve vuelos con precio y prepara el guardado', async () => {
  const r = (await run()).body as Result
  assert.equal(r.flights.length, 1)
  const p = toProposal(r.flights[0], r.flights[0], r, 2)
  assert.equal(p.price, 100.5)
  assert.equal(p.data.equipaje, 'No informado')
})
test('autocompletar en español', () => {
  const list = [['LHR', 'London', 'Heathrow', 'GB'], ['LGW', 'London (Crawley)', 'Gatwick', 'GB']] as [string, string, string, string][]
  assert.deepEqual(suggestPlaces(list, 'Londres')[0].codes, ['LHR', 'LGW'])
})

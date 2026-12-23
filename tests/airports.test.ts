import { test } from 'node:test'
import assert from 'node:assert/strict'
import { airportByCode, searchAirports } from '../src/lib/airports.ts'

test('busca aeropuertos por ciudad sin distinguir acentos', () => {
  assert.equal(searchAirports('sao paulo')[0].code, 'GRU')
  assert.ok(searchAirports('malaga').some(airport => airport.code === 'AGP'))
})

test('prioriza el código IATA exacto y no confunde búsquedas vacías', () => {
  assert.equal(searchAirports('CDG')[0].code, 'CDG')
  assert.deepEqual(searchAirports(''), [])
  assert.equal(airportByCode('mad')?.city, 'Madrid')
})

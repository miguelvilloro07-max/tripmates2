import { test } from 'node:test'
import assert from 'node:assert/strict'
import { flightLinks, stayLinks } from '../src/lib/links.ts'

const s = { from: 'mad', to: 'CDG', start: '2027-01-02', end: '2027-01-05', people: '2', max: '150', direct: true }
test('enlaces de vuelos y alojamiento', () => {
  const flights = flightLinks(s)
  const [, sky, kayak] = flights
  assert.equal(flights.length, 3)
  assert.match(flights[0][1], /2%20adults/)
  assert.match(sky[1], /mad\/cdg\/270102\/270105\/\?adultsv2=2&preferdirects=true/)
  assert.match(kayak[1], /MAD-CDG\/2027-01-02\/2027-01-05\/2adults\?fs=stops=0;price=-150/)
  const stays = stayLinks({ ...s, to: 'San Sebastián' })
  assert.equal(stays.length, 3)
  assert.match(stays[0][1], /ss=San\+Sebasti%C3%A1n.*group_adults=2/)
  assert.match(stays[2][1], /destination=San\+Sebasti%C3%A1n.*adults=2/)
  assert.match(stayLinks({ ...s, rooms: '3' })[0][1], /no_rooms=3/)
})

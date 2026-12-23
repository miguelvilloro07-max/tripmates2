import assert from 'node:assert/strict'
import test from 'node:test'
import { isValidDate, mapFlightOffers, mapHotelOffers } from '../supabase/functions/_shared/amadeus.ts'

test('validates calendar dates instead of accepting normalized invalid dates', () => {
  assert.equal(isValidDate('2028-02-29'), true)
  assert.equal(isValidDate('2027-02-29'), false)
  assert.equal(isValidDate('2027-13-01'), false)
  assert.equal(isValidDate('2027-1-01'), false)
})

test('maps flight offers and ignores entries without usable prices or itineraries', () => {
  const offers = mapFlightOffers({
    data: [
      {
        id: 'flight-1',
        price: { total: '125.50', currency: 'EUR' },
        numberOfBookableSeats: 3,
        lastTicketingDate: '2027-05-01',
        itineraries: [{
          duration: 'PT2H10M',
          segments: [{
            departure: { iataCode: 'MAD', at: '2027-06-01T10:00:00' },
            arrival: { iataCode: 'BCN', at: '2027-06-01T12:10:00' },
            carrierCode: 'IB',
            number: '1234',
          }],
        }],
      },
      { id: 'no-price', price: { total: '0' }, itineraries: [] },
    ],
  })

  assert.equal(offers.length, 1)
  assert.deepEqual(offers[0].itineraries[0].segments[0], {
    departure: 'MAD',
    departureAt: '2027-06-01T10:00:00',
    arrival: 'BCN',
    arrivalAt: '2027-06-01T12:10:00',
    carrier: 'IB',
    flightNumber: 'IB1234',
  })
  assert.equal(offers[0].seats, 3)
})

test('maps the cheapest usable hotel offer and its policy details', () => {
  const offers = mapHotelOffers({
    data: [{
      hotel: {
        hotelId: 'HOTEL123',
        name: 'Hotel Central',
        rating: '4',
        address: { lines: ['Calle Mayor 1'], cityName: 'Madrid' },
      },
      offers: [
        { id: 'expensive', price: { total: '220', currency: 'EUR' } },
        {
          id: 'cheapest',
          price: { total: '180', currency: 'EUR' },
          room: { description: { text: 'Habitación doble' } },
          boardType: 'BREAKFAST',
          policies: { cancellation: { description: { text: 'Cancelación gratuita' } } },
        },
      ],
    }],
  })

  assert.deepEqual(offers[0], {
    id: 'cheapest',
    hotelId: 'HOTEL123',
    name: 'Hotel Central',
    rating: '4',
    address: 'Calle Mayor 1',
    price: 180,
    currency: 'EUR',
    room: 'Habitación doble',
    board: 'BREAKFAST',
    cancellation: 'Cancelación gratuita',
  })
})

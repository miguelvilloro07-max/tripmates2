import assert from 'node:assert/strict'
import test from 'node:test'
import { isValidDate, mapActivityOffers, mapFlightOffers, mapHotelOffers } from '../supabase/functions/_shared/search-provider.ts'

test('validates calendar dates instead of accepting normalized invalid dates', () => {
  assert.equal(isValidDate('2028-02-29'), true)
  assert.equal(isValidDate('2027-02-29'), false)
  assert.equal(isValidDate('2027-13-01'), false)
  assert.equal(isValidDate('2027-1-01'), false)
})

test('maps Google Flights results into per-passenger offers and applies the price limit', () => {
  const offers = mapFlightOffers({
    best_flights: [{
      departure_token: 'offer-token',
      price: 400,
      total_duration: 175,
      flights: [{
        departure_airport: { id: 'MAD', time: '2027-06-01 10:00' },
        arrival_airport: { id: 'BCN', time: '2027-06-01 12:55' },
        airline: 'Iberia',
        flight_number: 'IB1234',
      }],
      return_flights: [{
        departure_airport: { id: 'BCN', time: '2027-06-07 15:00' },
        arrival_airport: { id: 'MAD', time: '2027-06-07 16:25' },
        airline: 'Iberia',
        flight_number: 'IB4321',
      }],
    }],
    other_flights: [{
      price: 500,
      flights: [{
        departure_airport: { id: 'MAD' },
        arrival_airport: { id: 'BCN' },
      }],
    }],
  }, 2, 210)

  assert.equal(offers.length, 1)
  assert.equal(offers[0].price, 200)
  assert.equal(offers[0].itineraries.length, 2)
  assert.equal(offers[0].itineraries[0].segments[0].flightNumber, 'IB1234')
  assert.equal(offers[0].currency, 'EUR')
})

test('maps hotel results only when a total stay price is available', () => {
  const offers = mapHotelOffers({
    properties: [
      {
        property_token: 'hotel-token',
        name: 'Hotel Central',
        overall_rating: 4.3,
        reviews: 1234,
        type: 'vacation rental',
        address: 'Calle Mayor 1, Madrid',
        rate_per_night: { extracted_lowest: 60 },
        total_rate: { extracted_lowest: 180 },
        prices: [{ source: 'Booking.com', free_cancellation: true }],
        amenities: ['Kitchen', 'Free Wi-Fi'],
        images: [{ thumbnail: 'https://example.com/hotel.jpg' }],
        link: 'https://example.com/hotel',
      },
      {
        name: 'Nightly-only Hotel',
        rate_per_night: { extracted_lowest: 80 },
      },
    ],
  })

  assert.equal(offers.length, 1)
  assert.equal(offers[0].name, 'Hotel Central')
  assert.equal(offers[0].price, 180)
  assert.equal(offers[0].rating, '4.3')
  assert.equal(offers[0].reviews, '1234')
  assert.equal(offers[0].pricePerNight, 60)
  assert.equal(offers[0].freeCancellation, true)
  assert.equal(offers[0].cancellation, 'Cancelación gratis')
  assert.deepEqual(offers[0].amenities, ['Kitchen', 'Free Wi-Fi'])
  assert.equal(offers[0].image, 'https://example.com/hotel.jpg')
  assert.equal(offers[0].link, 'https://example.com/hotel')
})

test('maps Google Maps activity results to safe Google Maps links', () => {
  const offers = mapActivityOffers({
    local_results: [{
      title: 'Museo de prueba',
      address: 'Calle Mayor 1',
      gps_coordinates: { latitude: 41.65, longitude: -0.88 },
      rating: 4.7,
      reviews: 125,
      open_state: 'Abierto',
    }],
  })

  assert.equal(offers.length, 1)
  assert.equal(offers[0].rating, '4.7')
  assert.equal(offers[0].reviews, '125')
  assert.match(offers[0].link, /^https:\/\/www\.google\.com\/maps\/search/)
})

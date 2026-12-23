export type Airport = { code: string; name: string; city: string; country: string }

export const airports: Airport[] = [
  { code: 'MAD', name: 'Adolfo Suárez Madrid-Barajas', city: 'Madrid', country: 'España' },
  { code: 'BCN', name: 'Josep Tarradellas Barcelona-El Prat', city: 'Barcelona', country: 'España' },
  { code: 'PMI', name: 'Palma de Mallorca', city: 'Palma', country: 'España' },
  { code: 'AGP', name: 'Málaga-Costa del Sol', city: 'Málaga', country: 'España' },
  { code: 'VLC', name: 'Valencia', city: 'Valencia', country: 'España' },
  { code: 'SVQ', name: 'Sevilla', city: 'Sevilla', country: 'España' },
  { code: 'BIO', name: 'Bilbao', city: 'Bilbao', country: 'España' },
  { code: 'ALC', name: 'Alicante-Elche', city: 'Alicante', country: 'España' },
  { code: 'IBZ', name: 'Ibiza', city: 'Ibiza', country: 'España' },
  { code: 'TFN', name: 'Tenerife Norte', city: 'Tenerife', country: 'España' },
  { code: 'TFS', name: 'Tenerife Sur', city: 'Tenerife', country: 'España' },
  { code: 'LPA', name: 'Gran Canaria', city: 'Las Palmas', country: 'España' },
  { code: 'LHR', name: 'Heathrow', city: 'Londres', country: 'Reino Unido' },
  { code: 'LGW', name: 'Gatwick', city: 'Londres', country: 'Reino Unido' },
  { code: 'STN', name: 'Stansted', city: 'Londres', country: 'Reino Unido' },
  { code: 'LCY', name: 'London City', city: 'Londres', country: 'Reino Unido' },
  { code: 'LTN', name: 'Luton', city: 'Londres', country: 'Reino Unido' },
  { code: 'MAN', name: 'Manchester', city: 'Manchester', country: 'Reino Unido' },
  { code: 'EDI', name: 'Edimburgo', city: 'Edimburgo', country: 'Reino Unido' },
  { code: 'CDG', name: 'Charles de Gaulle', city: 'París', country: 'Francia' },
  { code: 'ORY', name: 'Orly', city: 'París', country: 'Francia' },
  { code: 'NCE', name: 'Côte d’Azur', city: 'Niza', country: 'Francia' },
  { code: 'AMS', name: 'Schiphol', city: 'Ámsterdam', country: 'Países Bajos' },
  { code: 'BRU', name: 'Brussels Airport', city: 'Bruselas', country: 'Bélgica' },
  { code: 'FRA', name: 'Frankfurt', city: 'Frankfurt', country: 'Alemania' },
  { code: 'MUC', name: 'Franz Josef Strauss', city: 'Múnich', country: 'Alemania' },
  { code: 'BER', name: 'Berlin Brandenburg', city: 'Berlín', country: 'Alemania' },
  { code: 'FCO', name: 'Leonardo da Vinci-Fiumicino', city: 'Roma', country: 'Italia' },
  { code: 'MXP', name: 'Malpensa', city: 'Milán', country: 'Italia' },
  { code: 'VCE', name: 'Marco Polo', city: 'Venecia', country: 'Italia' },
  { code: 'LIS', name: 'Humberto Delgado', city: 'Lisboa', country: 'Portugal' },
  { code: 'OPO', name: 'Francisco Sá Carneiro', city: 'Oporto', country: 'Portugal' },
  { code: 'ATH', name: 'Eleftherios Venizelos', city: 'Atenas', country: 'Grecia' },
  { code: 'IST', name: 'Istanbul Airport', city: 'Estambul', country: 'Turquía' },
  { code: 'SAW', name: 'Sabiha Gökçen', city: 'Estambul', country: 'Turquía' },
  { code: 'ZRH', name: 'Zurich Airport', city: 'Zúrich', country: 'Suiza' },
  { code: 'GVA', name: 'Geneva Airport', city: 'Ginebra', country: 'Suiza' },
  { code: 'VIE', name: 'Vienna International', city: 'Viena', country: 'Austria' },
  { code: 'PRG', name: 'Václav Havel', city: 'Praga', country: 'Chequia' },
  { code: 'WAW', name: 'Chopin Airport', city: 'Varsovia', country: 'Polonia' },
  { code: 'BUD', name: 'Budapest Ferenc Liszt', city: 'Budapest', country: 'Hungría' },
  { code: 'CPH', name: 'Copenhagen Airport', city: 'Copenhague', country: 'Dinamarca' },
  { code: 'ARN', name: 'Arlanda', city: 'Estocolmo', country: 'Suecia' },
  { code: 'OSL', name: 'Oslo Gardermoen', city: 'Oslo', country: 'Noruega' },
  { code: 'HEL', name: 'Helsinki Airport', city: 'Helsinki', country: 'Finlandia' },
  { code: 'DUB', name: 'Dublin Airport', city: 'Dublín', country: 'Irlanda' },
  { code: 'JFK', name: 'John F. Kennedy', city: 'Nueva York', country: 'Estados Unidos' },
  { code: 'EWR', name: 'Newark Liberty', city: 'Nueva York', country: 'Estados Unidos' },
  { code: 'LGA', name: 'LaGuardia', city: 'Nueva York', country: 'Estados Unidos' },
  { code: 'LAX', name: 'Los Angeles International', city: 'Los Ángeles', country: 'Estados Unidos' },
  { code: 'SFO', name: 'San Francisco International', city: 'San Francisco', country: 'Estados Unidos' },
  { code: 'ORD', name: 'O’Hare', city: 'Chicago', country: 'Estados Unidos' },
  { code: 'MIA', name: 'Miami International', city: 'Miami', country: 'Estados Unidos' },
  { code: 'BOS', name: 'Logan International', city: 'Boston', country: 'Estados Unidos' },
  { code: 'ATL', name: 'Hartsfield-Jackson', city: 'Atlanta', country: 'Estados Unidos' },
  { code: 'LAS', name: 'Harry Reid International', city: 'Las Vegas', country: 'Estados Unidos' },
  { code: 'SEA', name: 'Seattle-Tacoma', city: 'Seattle', country: 'Estados Unidos' },
  { code: 'DFW', name: 'Dallas-Fort Worth', city: 'Dallas', country: 'Estados Unidos' },
  { code: 'YYZ', name: 'Toronto Pearson', city: 'Toronto', country: 'Canadá' },
  { code: 'YVR', name: 'Vancouver International', city: 'Vancouver', country: 'Canadá' },
  { code: 'HND', name: 'Haneda', city: 'Tokio', country: 'Japón' },
  { code: 'NRT', name: 'Narita', city: 'Tokio', country: 'Japón' },
  { code: 'KIX', name: 'Kansai International', city: 'Osaka', country: 'Japón' },
  { code: 'ICN', name: 'Incheon International', city: 'Seúl', country: 'Corea del Sur' },
  { code: 'PEK', name: 'Beijing Capital', city: 'Pekín', country: 'China' },
  { code: 'PVG', name: 'Shanghai Pudong', city: 'Shanghái', country: 'China' },
  { code: 'HKG', name: 'Hong Kong International', city: 'Hong Kong', country: 'Hong Kong' },
  { code: 'SIN', name: 'Changi', city: 'Singapur', country: 'Singapur' },
  { code: 'BKK', name: 'Suvarnabhumi', city: 'Bangkok', country: 'Tailandia' },
  { code: 'KUL', name: 'Kuala Lumpur International', city: 'Kuala Lumpur', country: 'Malasia' },
  { code: 'DPS', name: 'Ngurah Rai', city: 'Bali', country: 'Indonesia' },
  { code: 'DEL', name: 'Indira Gandhi International', city: 'Delhi', country: 'India' },
  { code: 'BOM', name: 'Chhatrapati Shivaji Maharaj', city: 'Mumbai', country: 'India' },
  { code: 'DXB', name: 'Dubai International', city: 'Dubái', country: 'Emiratos Árabes Unidos' },
  { code: 'DOH', name: 'Hamad International', city: 'Doha', country: 'Catar' },
  { code: 'AUH', name: 'Zayed International', city: 'Abu Dabi', country: 'Emiratos Árabes Unidos' },
  { code: 'GRU', name: 'Guarulhos', city: 'São Paulo', country: 'Brasil' },
  { code: 'GIG', name: 'Galeão', city: 'Río de Janeiro', country: 'Brasil' },
  { code: 'EZE', name: 'Ministro Pistarini', city: 'Buenos Aires', country: 'Argentina' },
  { code: 'SCL', name: 'Arturo Merino Benítez', city: 'Santiago', country: 'Chile' },
  { code: 'LIM', name: 'Jorge Chávez', city: 'Lima', country: 'Perú' },
  { code: 'BOG', name: 'El Dorado', city: 'Bogotá', country: 'Colombia' },
  { code: 'MEX', name: 'Benito Juárez', city: 'Ciudad de México', country: 'México' },
  { code: 'CUN', name: 'Cancún International', city: 'Cancún', country: 'México' },
  { code: 'CMN', name: 'Mohammed V', city: 'Casablanca', country: 'Marruecos' },
  { code: 'RAK', name: 'Marrakech Menara', city: 'Marrakech', country: 'Marruecos' },
  { code: 'CAI', name: 'Cairo International', city: 'El Cairo', country: 'Egipto' },
  { code: 'JNB', name: 'O. R. Tambo', city: 'Johannesburgo', country: 'Sudáfrica' },
  { code: 'CPT', name: 'Cape Town International', city: 'Ciudad del Cabo', country: 'Sudáfrica' },
  { code: 'SYD', name: 'Sydney Kingsford Smith', city: 'Sídney', country: 'Australia' },
  { code: 'MEL', name: 'Melbourne Airport', city: 'Melbourne', country: 'Australia' },
  { code: 'AKL', name: 'Auckland Airport', city: 'Auckland', country: 'Nueva Zelanda' },
]

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim()
}

export function searchAirports(query: string, limit = 8): Airport[] {
  const term = normalize(query)
  if (!term) return []
  return airports
    .filter(airport => [airport.code, airport.name, airport.city, airport.country].some(value => normalize(value).includes(term)))
    .sort((a, b) => {
      const score = (airport: Airport) => normalize(airport.code) === term ? 0
        : normalize(airport.city).startsWith(term) ? 1
          : normalize(airport.name).startsWith(term) ? 2 : 3
      return score(a) - score(b) || a.city.localeCompare(b.city, 'es')
    })
    .slice(0, limit)
}

export function airportByCode(code: string) {
  return airports.find(airport => airport.code === code.trim().toUpperCase())
}

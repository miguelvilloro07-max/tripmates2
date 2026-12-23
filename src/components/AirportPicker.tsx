import { useEffect, useMemo, useState, type FocusEvent } from 'react'
import { MapPin } from 'lucide-react'
import { airportByCode, searchAirports, type Airport } from '../lib/airports'
import { input } from './ui'

type Props = {
  label: string
  value: string
  placeholder: string
  onChange: (code: string) => void
  disabled?: boolean
}

function displayAirport(airport: Airport) {
  if (!airport.name || !airport.country) return airport.code
  return `${airport.city} — ${airport.name} (${airport.code})`
}

export default function AirportPicker({ label, value, placeholder, onChange, disabled = false }: Props) {
  const selected = airportByCode(value)
  const [query, setQuery] = useState(() => selected ? displayAirport(selected) : value)
  const [open, setOpen] = useState(false)
  const results = useMemo(() => searchAirports(query), [query])
  const listId = `airport-options-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  useEffect(() => {
    if (value) setQuery(displayAirport(airportByCode(value) ?? { code: value.toUpperCase(), name: '', city: value.toUpperCase(), country: '' }))
    else if (!open) setQuery('')
  }, [value, open])

  function changeQuery(value: string) {
    setQuery(value)
    setOpen(true)
    onChange(/^[a-z]{3}$/i.test(value.trim()) ? value.trim().toUpperCase() : '')
  }

  function blur(e: FocusEvent<HTMLDivElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false)
  }

  function choose(airport: Airport) {
    onChange(airport.code)
    setQuery(displayAirport(airport))
    setOpen(false)
  }

  return (
    <div className="relative" onBlur={blur}>
      <label className="block">{label}
        <input
          type="search"
          required
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-label={label}
          maxLength={80}
          disabled={disabled}
          placeholder={placeholder}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={e => changeQuery(e.target.value)}
          className={input}
        />
      </label>
      {open && query.trim().length > 0 && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-line bg-card shadow-lg">
          {results.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Aeropuertos sugeridos">
              {results.map(airport => (
                <li key={airport.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={value === airport.code}
                    disabled={disabled}
                    onClick={() => choose(airport)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-bg focus-visible:bg-bg"
                  >
                    <MapPin className="mt-0.5 shrink-0 text-sea" size={17} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{airport.city} · {airport.code}</span>
                      <span className="block text-sm text-muted">{airport.name}, {airport.country}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-3 text-sm text-muted">No hay coincidencias en la lista. Puedes escribir directamente un código IATA de 3 letras.</p>
          )}
        </div>
      )}
      <p className="mt-1 text-xs text-muted">Busca ciudad o aeropuerto; selecciona una sugerencia. También puedes escribir un código IATA de 3 letras.</p>
    </div>
  )
}

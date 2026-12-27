import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { describe, hours, toProposal, type Place } from '../lib/flights'
import { flightLinks } from '../lib/links'
import { euro } from '../lib/proposals'
import type { Flight, Result } from '../../supabase/functions/flights/core'
import AirportInput from './AirportInput'
import { button, card, input, secondary } from './ui'

type Found = { place: Place; result?: Result; error?: string }
type Query = { from: string[]; out: string; back: string; adults: number; max?: number; direct: boolean; outTimes: number[]; backTimes: number[] }

async function call(body: object): Promise<{ result?: Result; error?: string }> {
  const { data, error } = await supabase.functions.invoke('flights', { body })
  if (!error) return { result: data }
  const info = await error.context?.json?.().catch(() => null)
  return { error: info?.error ?? 'No se pudo conectar con el buscador. ¿Está desplegada la función «flights»?' }
}
const HourSelect = ({ name, value, text }: { name: string; value: number; text: string }) => (
  <label>{text}<select name={name} defaultValue={value} className={input}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{h}:{value === 23 ? '59' : '00'}</option>)}</select></label>
)

export default function Flights({ trip, onSaved }: { trip: Trip; onSaved: () => void }) {
  const [from, setFrom] = useState<Place[]>([])
  const [first, setFirst] = useState<Place[]>([])
  const [second, setSecond] = useState<Place[]>([])
  const [query, setQuery] = useState<Query>()
  const [found, setFound] = useState<Found[]>([])
  const [returns, setReturns] = useState<Record<string, Result>>({})
  const [sort, setSort] = useState<'price' | 'duration'>('price')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const sorted = (list: Flight[]) => [...list].sort((a, b) => a[sort] - b[sort])

  async function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const origin = [...new Set(from.flatMap(p => p.codes))]
    const places = [...first, ...second]
    if (!origin.length || !first.length) return setMessage('Elige origen y destino en la lista de sugerencias.')
    if (origin.length > 7) return setMessage('Máximo 7 aeropuertos de origen.')
    const q: Query = {
      from: origin, out: String(f.get('out')), back: String(f.get('back')), adults: Number(f.get('adults')),
      max: Number(f.get('max')) || undefined, direct: f.has('direct'),
      outTimes: [Number(f.get('o1')), Number(f.get('o2'))], backTimes: [Number(f.get('b1')), Number(f.get('b2'))],
    }
    setBusy(true); setMessage(''); setReturns({}); setQuery(q)
    const next: Found[] = []
    for (const place of places) next.push({ place, ...await call({ ...q, to: place.codes }) })
    setFound(next); setBusy(false)
  }
  async function loadReturns(flight: Flight, place: Place) {
    setBusy(true); setMessage('')
    const { result, error } = await call({ ...query, to: place.codes, token: flight.token })
    if (result) setReturns(r => ({ ...r, [flight.token!]: result }))
    setMessage(error ?? (result?.flights.length ? '' : 'No hay vueltas con esos filtros.'))
    setBusy(false)
  }
  async function save(out: Flight, back: Flight, result: Result) {
    const { error } = await supabase.from('proposals').insert({ ...toProposal(out, back, result, query!.adults), trip_id: trip.id })
    setMessage(!error ? 'Vuelo guardado en el viaje.' : error.code === '23505' ? 'Ese vuelo ya estaba guardado.' : `No se pudo guardar: ${error.message}`)
    onSaved()
  }

  const Card = ({ f, children }: { f: Flight; children: React.ReactNode }) => {
    const d = describe(f)
    return (
      <div className="border-t border-line pt-3">
        <p className="font-bold">{d.airlines}: {euro(f.price)} <span className="font-normal">total ida y vuelta</span></p>
        <p>{d.times}</p>
        <p className="text-sm text-muted">{hours(f.duration)}, {d.stops}. {d.numbers}{f.bags.length > 0 && `. ${f.bags.join('; ')}`}</p>
        {children}
      </div>
    )
  }
  const links = (place: Place) => query && flightLinks({ from: query.from[0], to: place.codes[0], start: query.out, end: query.back, people: String(query.adults), max: query.max ? String(Math.floor(query.max / query.adults)) : '', direct: query.direct })
  const best = (key: 'price' | 'duration') => found.flatMap(x => x.result?.flights.map(f => ({ f, place: x.place })) ?? []).sort((a, b) => a.f[key] - b.f[key])[0]
  const cheap = best('price'), quick = best('duration')

  return (
    <>
      <form onSubmit={search} className={card}>
        <h2 className="text-xl font-bold">Buscar vuelos (ida y vuelta)</h2>
        <AirportInput label="Origen (puedes añadir varios)" value={from} onChange={setFrom} multiple />
        <AirportInput label={`Destino (${trip.destination})`} value={first} onChange={setFirst} />
        <AirportInput label="Segundo destino para comparar (opcional)" value={second} onChange={setSecond} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label>Ida<input name="out" type="date" required defaultValue={trip.start_date} className={input} /></label>
          <label>Vuelta<input name="back" type="date" required defaultValue={trip.end_date} className={input} /></label>
          <label>Adultos<input name="adults" type="number" required min="1" max="9" defaultValue="2" className={input} /></label>
          <label>Precio máximo total (€)<input name="max" type="number" min="1" step="1" className={input} /></label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <HourSelect name="o1" value={0} text="Ida: desde" /><HourSelect name="o2" value={23} text="Ida: hasta" />
          <HourSelect name="b1" value={0} text="Vuelta: desde" /><HourSelect name="b2" value={23} text="Vuelta: hasta" />
        </div>
        <label className="flex gap-2"><input type="checkbox" name="direct" />Solo directos</label>
        <button disabled={busy} className={button}>{busy ? 'Buscando…' : 'Buscar'}</button>
        <p className="text-sm text-muted">Cada destino gasta 1 búsqueda y ver las vueltas, otra. Repetir lo mismo en 3 horas no gasta.</p>
      </form>
      {message && <p role="status" className="mt-4 font-semibold">{message}</p>}
      {found.length > 0 && (
        <section className={card}>
          <label className="block">Ordenar por<select value={sort} onChange={e => setSort(e.target.value as 'price' | 'duration')} className={input}><option value="price">Precio</option><option value="duration">Duración de la ida</option></select></label>
          {found.length > 1 && cheap && <p>Más barato: <strong>{cheap.place.label}</strong> ({euro(cheap.f.price)}). Ida más corta: <strong>{quick.place.label}</strong> ({hours(quick.f.duration)}).</p>}
          {found.map(({ place, result, error }) => (
            <div key={place.label} className="space-y-3">
              <h3 className="text-lg font-bold">{place.label}</h3>
              {error && <p role="alert">{error}</p>}
              {result && <p className="text-sm text-muted">Google Flights vía SerpApi, consultado el {new Date(result.fetchedAt).toLocaleString('es')}. El precio puede haber cambiado.</p>}
              {result && !result.flights.length && <p>Sin resultados con esos filtros.</p>}
              {sorted(result?.flights ?? []).slice(0, 10).map((f, i) => (
                <Card key={i} f={f}>
                  {f.token && !returns[f.token] && <button disabled={busy} onClick={() => loadReturns(f, place)} className={secondary}>Ver vueltas (1 búsqueda)</button>}
                  {f.token && returns[f.token] && (
                    <div className="mt-2 space-y-3 border-l-4 border-sea pl-3">
                      <p className="font-semibold">Elige la vuelta</p>
                      {sorted(returns[f.token].flights).slice(0, 10).map((r, j) => (
                        <Card key={j} f={r}><button onClick={() => save(f, r, returns[f.token!])} className={button}>Guardar en el viaje</button></Card>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
              <p className="flex flex-wrap gap-3">Buscar fuera: {links(place)?.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer" className="text-sea underline">{name}</a>)}</p>
            </div>
          ))}
        </section>
      )}
    </>
  )
}

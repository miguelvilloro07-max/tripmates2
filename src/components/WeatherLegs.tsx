import { useEffect, useState } from 'react'
import type { Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { today } from '../lib/proposals'
import { card } from './ui'

type Leg = { city: string; arrive: string; depart: string }
const get = async (url: string) => { const r = await fetch(url, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(); return r.json() }

export default function WeatherLegs({ trip }: { trip: Trip }) {
  const legs = useRows<Leg>('trip_legs', '*', trip.id)
  const [lines, setLines] = useState<string[]>([])
  const cities = [...new Set((legs.rows ?? []).map(l => l.city))]
  const key = cities.join('|')
  useEffect(() => {
    if (!cities.length) return
    let gone = false
    ;(async () => {
      const out: string[] = []
      for (const city of cities) {
        try {
          const place = (await get(`https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name: city, count: '1', language: 'es' })}`)).results[0]
          const { daily: d } = await get(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16`)
          const i = d.time.indexOf(today())
          const j = i >= 0 ? i : 0
          out.push(`${place.name}: hoy ${d.temperature_2m_min[j]} a ${d.temperature_2m_max[j]} °C, lluvia ${d.precipitation_probability_max[j] ?? '?'} %`)
          const wet = d.time.map((t: string, n: number) => [t, d.precipitation_probability_max[n]]).filter(([, p]: [string, number]) => p >= 60)
          if (wet.length) out.push(`☔ Lluvia probable en ${place.name}: ${wet.map(([t]: [string]) => new Date(`${t}T12:00`).toLocaleDateString('es', { day: 'numeric', month: 'short' })).join(', ')}`)
        } catch { out.push(`${city}: sin previsión ahora mismo`) }
      }
      if (!gone) setLines(out)
    })()
    return () => { gone = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  if (!cities.length) return null
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🌦️ El tiempo en vuestras ciudades</h2>
      {lines.length === 0 ? <p className="text-muted">Cargando previsión…</p> : lines.map(l => <p key={l}>{l}</p>)}
      <p className="text-sm text-muted">Previsión de 16 días de Open-Meteo; para agosto aún no llega, se verá al acercarse el viaje.</p>
    </section>
  )
}

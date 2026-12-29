import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { card } from '../components/ui'

type Shared = {
  name: string; destination: string; start_date: string; end_date: string
  legs: { city: string; arrive: string; depart: string }[]
  items: { day: string; start_time: string | null; title: string }[]
  stays: { title: string }[]
}
const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })

export default function Compartido() {
  const { token } = useParams()
  const [data, setData] = useState<Shared | null>()
  useEffect(() => {
    supabase.rpc('shared_trip', { token }).then(({ data }) => setData((data as Shared) ?? null))
  }, [token])
  if (data === undefined) return <p className="mt-6">Cargando…</p>
  if (!data) return <p className="mt-6">Este enlace ya no vale o el viaje dejó de compartirse.</p>
  return (
    <>
      <section className="rounded-[2rem] bg-[#0f5f59] p-6 text-white">
        <p className="text-sm font-semibold">{data.destination}</p>
        <h1 className="mt-2 text-3xl font-bold">{data.name}</h1>
        <p className="mt-2 text-white/85">{fmt(data.start_date)} — {fmt(data.end_date)}</p>
      </section>
      {data.legs.length > 0 && (
        <section className={card}>
          <h2 className="text-xl font-bold">Ciudades</h2>
          {data.legs.map((l, i) => <p key={i}>{l.city}: {fmt(l.arrive)} — {fmt(l.depart)}</p>)}
        </section>
      )}
      {data.stays.length > 0 && (
        <section className={card}>
          <h2 className="text-xl font-bold">Alojamiento</h2>
          {data.stays.map((s, i) => <p key={i}>{s.title}</p>)}
        </section>
      )}
      <section className={card}>
        <h2 className="text-xl font-bold">Itinerario</h2>
        {data.items.length === 0 && <p className="text-muted">Todavía sin planes cerrados.</p>}
        {data.items.map((i, n) => <p key={n}>{fmt(i.day)}{i.start_time ? `, ${i.start_time.slice(0, 5)}` : ''}: {i.title}</p>)}
      </section>
      <p className="mt-4 text-sm text-muted">Vista compartida de TripMates, solo lectura.</p>
    </>
  )
}

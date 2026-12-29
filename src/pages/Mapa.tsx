import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import TripPage from '../components/TripPage'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { locate } from '../lib/osm'
import type { Proposal } from '../lib/proposals'
import { card, secondary } from '../components/ui'

type Row = Proposal & { kind: string; favorite: boolean }
type Item = { id: string; title: string; lat: number | null; lon: number | null }
const layers = { stay: ['Alojamientos', '#7c3aed'], activity: ['Actividades', '#0f766e'], food: ['Restaurantes', '#ea580c'], favorite: ['Favoritos', '#e11d48'], plan: ['Itinerario', '#2563eb'] }
type Layer = keyof typeof layers

function View({ trip }: { trip: Trip }) {
  const proposals = useRows<Row>('proposals', '*', trip.id)
  const items = useRows<Item>('itinerary_items', '*', trip.id)
  const [shown, setShown] = useState<Layer[]>(Object.keys(layers) as Layer[])
  const [message, setMessage] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const group = useRef(L.layerGroup())

  useEffect(() => {
    const m = L.map(box.current!).setView([40, 0], 3)
    // https://operations.osmfoundation.org/policies/tiles/ : atribución visible y sin descargas masivas
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m)
    group.current.addTo(m)
    map.current = m
    return () => { m.remove() }
  }, [])

  const points = [
    ...(proposals.rows ?? []).filter(p => p.data.lat && p.data.lon).map(p => ({
      title: p.title, lat: Number(p.data.lat), lon: Number(p.data.lon),
      layer: (p.favorite ? 'favorite' : p.kind === 'stay' ? 'stay' : ['Restaurantes', 'Bares y pubs'].includes(p.data.categoria) ? 'food' : 'activity') as Layer,
    })),
    ...(items.rows ?? []).filter(i => i.lat !== null && i.lon !== null).map(i => ({ title: i.title, lat: i.lat!, lon: i.lon!, layer: 'plan' as Layer })),
  ]
  const visible = points.filter(p => shown.includes(p.layer))
  const signature = JSON.stringify(visible)

  useEffect(() => {
    group.current.clearLayers()
    for (const p of visible) {
      const popup = document.createElement('div')
      popup.textContent = p.title
      const a = document.createElement('a')
      Object.assign(a, { href: `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`, target: '_blank', rel: 'noreferrer', textContent: 'Cómo llegar' })
      a.style.display = 'block'
      popup.append(a)
      L.circleMarker([p.lat, p.lon], { radius: 9, color: layers[p.layer][1], fillOpacity: 0.8 }).bindPopup(popup).addTo(group.current)
    }
    if (visible.length) map.current?.fitBounds(visible.map(p => [p.lat, p.lon] as [number, number]), { padding: [30, 30], maxZoom: 15 })
  }, [signature])

  async function place(p: Row) {
    setMessage('Buscando…')
    const hit = await locate(`${p.data.ubicacion || p.title}, ${trip.destination}`).catch(() => undefined)
    if (!hit) return setMessage('No encontrado. Guarda la propuesta con una dirección más precisa.')
    const { error } = await supabase.from('proposals').update({ data: { ...p.data, lat: hit.lat, lon: hit.lon } }).eq('id', p.id)
    setMessage(error ? 'No se pudo guardar.' : `Situado en: ${hit.display_name}. Compruébalo.`)
    proposals.reload()
  }

  return (
    <>
      <div className="my-4 flex flex-wrap gap-3">
        {(Object.keys(layers) as Layer[]).map(k => (
          <label key={k} className="flex items-center gap-1" style={{ color: layers[k][1] }}>
            <input type="checkbox" checked={shown.includes(k)} onChange={() => setShown(shown.includes(k) ? shown.filter(x => x !== k) : [...shown, k])} />{layers[k][0]}
          </label>
        ))}
      </div>
      <div ref={box} className="relative z-0 h-[60dvh] rounded-2xl" />
      {!points.length && <p className="mt-3 text-muted">Aún no hay puntos con ubicación.</p>}
      {(() => {
        const home = (proposals.rows ?? []).find(p => p.kind === 'stay' && p.favorite && p.data.lat)
        if (!home) return null
        const km = (lat: number, lon: number) => {
          const r = (x: number) => x * Math.PI / 180
          const a = Math.sin(r(lat - Number(home.data.lat)) / 2) ** 2 + Math.cos(r(Number(home.data.lat))) * Math.cos(r(lat)) * Math.sin(r(lon - Number(home.data.lon)) / 2) ** 2
          return 6371 * 2 * Math.asin(Math.sqrt(a))
        }
        const near = points.filter(p => p.title !== home.title).map(p => ({ ...p, d: km(p.lat, p.lon) })).sort((a, b) => a.d - b.d)
        return (
          <section className={card}>
            <h2 className="text-xl font-bold">Distancias desde {home.title}</h2>
            {near.map((p, i) => <p key={i}>{p.title}: {p.d < 1 ? `${Math.round(p.d * 1000)} m` : `${p.d.toFixed(1).replace('.', ',')} km`} en línea recta</p>)}
          </section>
        )
      })()}
      <section className={card}>
        <h2 className="text-xl font-bold">Sin ubicar en el mapa</h2>
        {proposals.rows?.filter(p => p.kind !== 'flight' && !p.data.lat).map(p => (
          <p key={p.id} className="flex justify-between gap-3">{p.title}<button onClick={() => place(p)} className={secondary}>Ubicar</button></p>
        ))}
        {message && <p role="status">{message}</p>}
      </section>
    </>
  )
}
export default function Mapa() {
  return <TripPage title="Mapa">{t => <View key={t.id} trip={t} />}</TripPage>
}

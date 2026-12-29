import { useState } from 'react'
import type { Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { card, input } from './ui'

type Row = Record<string, unknown>
const text = (r: Row, keys: string[]) => keys.map(k => String(r[k] ?? '')).join(' · ')

export default function TripSearch({ trip }: { trip: Trip }) {
  const [q, setQ] = useState('')
  const messages = useRows<Row>('trip_messages', '*', trip.id)
  const ideas = useRows<Row>('trip_ideas', '*', trip.id)
  const proposals = useRows<Row>('proposals', '*', trip.id)
  const expenses = useRows<Row>('expenses', '*', trip.id)
  const entries = useRows<Row>('entries', '*', trip.id)
  const needle = q.trim().toLowerCase()
  const sources: [string, Row[], string[]][] = [
    ['💬 Chat', messages.rows ?? [], ['author_name', 'body']],
    ['💡 Ideas', ideas.rows ?? [], ['title', 'author_name']],
    ['📌 Propuestas', proposals.rows ?? [], ['title']],
    ['🧾 Gastos', expenses.rows ?? [], ['concept', 'category', 'notes']],
    ['📝 Notas y tareas', entries.rows ?? [], ['title', 'body']],
  ]
  const hits = needle.length < 2 ? [] : sources.flatMap(([label, rows, keys]) =>
    rows.filter(r => text(r, keys).toLowerCase().includes(needle)).map(r => ({ label, line: text(r, keys) }))).slice(0, 30)
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🔎 Buscar en el viaje</h2>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="pierogi, apartamento, taxi…" aria-label="Buscar en el viaje" className={input} />
      {needle.length >= 2 && hits.length === 0 && <p className="text-muted">Nada con «{q}» en chat, ideas, propuestas, gastos ni notas.</p>}
      {hits.map((h, i) => <p key={i}><strong>{h.label}</strong> {h.line}</p>)}
    </section>
  )
}

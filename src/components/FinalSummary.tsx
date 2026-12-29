import type { Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { today } from '../lib/proposals'
import { eur } from '../lib/money'
import { card } from './ui'

type Expense = { eur_cents: number; paid_by: string; shares: Record<string, number> }
type Pot = { kind: string; cents: number }
type Photo = { id: string }
type Item = { title: string; day: string | null }

export default function FinalSummary({ trip }: { trip: Trip }) {
  const expenses = useRows<Expense>('expenses', '*', trip.id)
  const pot = useRows<Pot>('pot_entries', '*', trip.id)
  const photos = useRows<Photo>('trip_photos', 'id', trip.id)
  const items = useRows<Item>('itinerary_items', '*', trip.id)
  const members = useRows<{ user_id: string; profiles: { name: string } | null }>('trip_members', 'user_id, profiles(name)', trip.id)
  if (today() <= trip.end_date) return null
  const total = (expenses.rows ?? []).reduce((a, e) => a + e.eur_cents, 0)
  const potBalance = (pot.rows ?? []).reduce((a, e) => a + (e.kind === 'in' ? e.cents : -e.cents), 0)
  const name = (id: string) => members.rows?.find(m => m.user_id === id)?.profiles?.name ?? 'Viajero'
  const share: Record<string, number> = {}
  for (const e of expenses.rows ?? []) for (const [id, c] of Object.entries(e.shares)) share[id] = (share[id] ?? 0) + c
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🏁 Resumen final del viaje</h2>
      <p>Gasto total registrado: <strong>{eur(total)}</strong>{members.rows?.length ? `, unos ${eur(Math.round(total / members.rows.length))} por persona` : ''}.</p>
      {Object.entries(share).map(([id, c]) => <p key={id}>{name(id)}: le corresponden {eur(c)}</p>)}
      <p>En el bote quedan {eur(potBalance)}.</p>
      <p>{photos.rows?.length ?? 0} fotos en el diario y {(items.rows ?? []).filter(i => i.day).length} planes en el itinerario.</p>
      <p className="text-muted">Comparte el enlace de solo lectura para enseñar cómo fue, y duplicad el viaje en Resumen para repetir.</p>
    </section>
  )
}

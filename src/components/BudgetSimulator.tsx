import { useState } from 'react'
import type { Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { euro, type Proposal } from '../lib/proposals'
import { card, input } from './ui'

type Row = Proposal & { kind: string; favorite: boolean }

export default function BudgetSimulator({ trip }: { trip: Trip }) {
  const proposals = useRows<Row>('proposals', '*', trip.id)
  const members = useRows<{ user_id: string }>('trip_members', 'user_id', trip.id)
  const [daily, setDaily] = useState(40)
  const people = Math.max(members.rows?.length ?? 8, 1)
  const nights = Math.max(Math.round((Date.parse(trip.end_date) - Date.parse(trip.start_date)) / 86400000), 1)
  const chosen = (proposals.rows ?? []).filter(p => p.favorite && p.price !== null)
  const fixed = chosen.reduce((a, p) => a + (Number(p.data.personas) > 0 ? p.price! / Number(p.data.personas) : p.kind === 'activity' ? p.price! : p.price! / people), 0)
  const total = fixed + daily * nights
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🧮 Simulador de presupuesto</h2>
      <p>Lo elegido con ★ sale a {euro(fixed)} por persona. Añade el gasto diario en comida, transporte y salir:</p>
      <label className="block">Gasto diario por persona: {daily} €
        <input type="range" min="0" max="120" step="5" value={daily} onChange={e => setDaily(Number(e.target.value))} className={input} />
      </label>
      <p className="text-2xl font-bold">{euro(total)} <span className="text-base font-semibold text-muted">por persona en {nights} noches</span></p>
      {trip.budget !== null && <p>{total <= trip.budget ? `Dentro del presupuesto de ${euro(trip.budget)}.` : `Os pasáis del presupuesto de ${euro(trip.budget)} por ${euro(total - trip.budget)}.`}</p>}
    </section>
  )
}

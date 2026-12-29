import { Link } from 'react-router-dom'
import type { Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { today, type Proposal } from '../lib/proposals'
import { card } from './ui'

type Row = Proposal & { kind: string; favorite: boolean }
type Poll = { question: string; deadline: string; votes: { user_id: string }[] }

export default function Countdown({ trip }: { trip: Trip }) {
  const proposals = useRows<Row>('proposals', '*', trip.id)
  const polls = useRows<Poll>('polls', '*, votes(*)', trip.id, 'votes')
  const members = useRows<{ user_id: string }>('trip_members', 'user_id', trip.id)
  const days = Math.round((Date.parse(trip.start_date) - Date.parse(today())) / 86400000)
  const all = proposals.rows ?? []
  const people = members.rows?.length ?? 0
  const openPolls = (polls.rows ?? []).filter(p => Date.parse(p.deadline) > Date.now())
  const checks: [boolean, string, string][] = [
    [all.some(p => p.kind === 'flight' && p.favorite), 'Vuelos elegidos (★)', `/explorar?viaje=${trip.id}`],
    [all.some(p => p.kind === 'stay' && p.favorite), 'Alojamiento elegido (★)', `/explorar?viaje=${trip.id}`],
    [all.some(p => p.kind === 'activity' && p.favorite), 'Actividades elegidas (★)', `/explorar?viaje=${trip.id}`],
    [openPolls.every(p => people > 0 && p.votes.length >= people), openPolls.length ? 'Todo el grupo ha votado' : 'Sin votaciones abiertas', 'votaciones'],
  ]
  const done = checks.filter(c => c[0]).length
  return (
    <section className={card}>
      <p className="text-3xl font-bold">{days > 0 ? `⏳ Faltan ${days} ${days === 1 ? 'día' : 'días'}` : today() <= trip.end_date ? '🎉 ¡Ya estáis de viaje!' : 'Viaje terminado'}</p>
      <p className="text-muted">Cerrado: {done} de {checks.length}. Marca con ★ en Resumen lo que el grupo elija.</p>
      <ul className="space-y-2">
        {checks.map(([ok, label, to]) => (
          <li key={label} className="flex items-center justify-between gap-3 rounded-xl bg-bg px-3 py-2">
            <span>{ok ? '✅' : '⬜'} {label}</span>
            {!ok && <Link to={to} relative={to.startsWith('/') ? undefined : 'path'} className="shrink-0 text-sea underline">Ir</Link>}
          </li>
        ))}
      </ul>
    </section>
  )
}

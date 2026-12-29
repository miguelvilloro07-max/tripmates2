import type { Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { today } from '../lib/proposals'
import { card } from './ui'

type Poll = { question: string; deadline: string; votes: { user_id: string }[] }
type Watch = { title: string; last_price: number | null; active: boolean }

export default function Alerts({ trip }: { trip: Trip }) {
  const polls = useRows<Poll>('polls', '*, votes(*)', trip.id, 'votes')
  const members = useRows<{ user_id: string }>('trip_members', 'user_id', trip.id)
  const watches = useRows<Watch>('price_watches', '*', trip.id)
  const days = Math.round((Date.parse(trip.start_date) - Date.parse(today())) / 86400000)
  const people = members.rows?.length ?? 0
  const alerts: string[] = []
  if (days === 7) alerts.push('⏳ Queda una semana para salir.')
  if (days === 1) alerts.push('⏳ Mañana salís. Revisad el equipaje compartido.')
  if (days === 0) alerts.push('🎉 ¡Hoy empieza el viaje!')
  for (const p of polls.rows ?? []) {
    const left = Date.parse(p.deadline) - Date.now()
    if (left > 0 && left < 86400000) alerts.push(`🗳️ La votación «${p.question}» cierra en menos de un día (${p.votes.length} de ${people} han votado).`)
    else if (left > 0 && people > 0 && p.votes.length < people) alerts.push(`🗳️ Faltan votos en «${p.question}»: ${p.votes.length} de ${people}.`)
  }
  for (const w of watches.rows ?? []) if (w.active) alerts.push(`👀 Muse vigila el precio de «${w.title}» cada lunes.`)
  if (!alerts.length) return null
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🔔 Avisos del grupo</h2>
      {alerts.map((a, i) => <p key={i}>{a}</p>)}
    </section>
  )
}

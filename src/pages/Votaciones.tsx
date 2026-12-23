import { useEffect, useState, type FormEvent } from 'react'
import TripPage from '../components/TripPage'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { tally } from '../lib/logic'
import type { Proposal } from '../lib/proposals'
import { button, card, input, secondary } from '../components/ui'

type Poll = {
  id: string; created_by: string; topic: string; question: string; deadline: string
  poll_options: { id: string; label: string }[]; votes: { user_id: string; option_id: string }[]
}
const topics = ['destino', 'fechas', 'vuelo', 'alojamiento', 'actividad', 'restaurante']
const food = ['Restaurantes', 'Bares y pubs']
const matches = (p: Proposal & { kind: string }, topic: string) =>
  topic === 'vuelo' ? p.kind === 'flight' : topic === 'alojamiento' ? p.kind === 'stay'
    : (topic === 'actividad' || topic === 'restaurante') && p.kind === 'activity' && food.includes(p.data.categoria) === (topic === 'restaurante')

function Polls({ trip, userId }: { trip: Trip; userId: string }) {
  const polls = useRows<Poll>('polls', '*, poll_options(*), votes(*)', trip.id, 'votes')
  const proposals = useRows<Proposal & { kind: string }>('proposals', '*', trip.id)
  const [topic, setTopic] = useState('destino')
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(i) }, [])
  const saved = proposals.rows?.filter(p => matches(p, topic)) ?? []

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form)
    const options = [
      ...saved.filter(p => f.getAll('proposal').includes(p.id)).map(p => ({ label: p.title, proposal_id: p.id })),
      ...String(f.get('extra')).split('\n').map(l => l.trim()).filter(Boolean).map(label => ({ label })),
    ]
    if (options.length < 2) return setError('Elige o escribe al menos 2 opciones.')
    const { error } = await supabase.rpc('create_poll', { t: trip.id, topic, question: String(f.get('question')).trim(), deadline: new Date(String(f.get('deadline'))).toISOString(), options })
    setError(error ? 'No se pudo crear. La fecha límite debe ser futura.' : '')
    if (!error) { form.reset(); polls.reload() }
  }
  async function vote(poll_id: string, option_id: string) {
    const { error } = await supabase.from('votes').upsert({ poll_id, option_id }, { onConflict: 'poll_id,user_id' })
    if (error) alert('No se pudo votar. Puede que haya terminado el plazo.')
    polls.reload()
  }
  async function remove(id: string) {
    if (!confirm('¿Borrar la votación y sus votos?')) return
    await supabase.from('polls').delete().eq('id', id)
    polls.reload()
  }

  return (
    <>
      <details className={card}>
        <summary className="cursor-pointer font-bold">Nueva votación</summary>
        <form onSubmit={create} className="space-y-4">
          <label className="block">Sobre<select value={topic} onChange={e => setTopic(e.target.value)} className={input}>{topics.map(t => <option key={t}>{t}</option>)}</select></label>
          <label className="block">Pregunta<input name="question" required maxLength={200} className={input} /></label>
          <label className="block">Fecha límite<input name="deadline" type="datetime-local" required className={input} /></label>
          {saved.map(p => <label key={p.id} className="flex gap-2"><input type="checkbox" name="proposal" value={p.id} />{p.title}</label>)}
          <label className="block">Otras opciones (una por línea)<textarea name="extra" className={input} /></label>
          {error && <p role="alert">{error}</p>}
          <button className={button}>Crear votación</button>
        </form>
      </details>
      {polls.error && <p role="alert">{polls.error}</p>}
      {polls.rows?.length === 0 && <p className="mt-6 text-muted">Aún no hay votaciones.</p>}
      {[...polls.rows ?? []].sort((a, b) => b.deadline.localeCompare(a.deadline)).map(p => {
        const closed = Date.parse(p.deadline) <= now
        const { counts, winners } = tally(p.poll_options, p.votes)
        const mine = p.votes.find(v => v.user_id === userId)?.option_id
        return (
          <section key={p.id} className={card}>
            <h2 className="text-xl font-bold">{p.question}</h2>
            <p className="text-sm text-muted">{p.topic}. {closed ? 'Cerrada' : 'Abierta'} (límite: {new Date(p.deadline).toLocaleString('es')})</p>
            <p className="font-semibold">{!winners.length ? 'Sin votos' : winners.length > 1 ? 'Empate' : closed ? 'Hay ganadora' : 'Va ganando una opción'}</p>
            {p.poll_options.map((o, i) => (
              <button key={o.id} disabled={closed} aria-pressed={mine === o.id} onClick={() => vote(p.id, o.id)}
                className={`flex w-full justify-between gap-3 rounded-xl border-2 p-3 text-left ${mine === o.id ? 'border-sea' : 'border-line'} ${winners.includes(o.id) ? 'font-bold' : ''}`}>
                <span>{winners.includes(o.id) && '★ '}{o.label}{mine === o.id && ' (tu voto)'}</span><span>{counts[i]}</span>
              </button>
            ))}
            {p.created_by === userId && <button onClick={() => remove(p.id)} className={secondary}>Borrar</button>}
          </section>
        )
      })}
    </>
  )
}

export default function Votaciones() {
  return <TripPage title="Votaciones">{(t, u) => <Polls key={t.id} trip={t} userId={u} />}</TripPage>
}

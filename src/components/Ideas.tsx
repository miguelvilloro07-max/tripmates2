import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { button, card, input, secondary } from './ui'

type Idea = { id: string; author_id: string; author_name: string; title: string; created_at: string }
type Vote = { idea_id: string; user_id: string; value: number }
type Comment = { id: string; idea_id: string; author_name: string; body: string; created_at: string }

export default function Ideas({ trip, userId, userName }: { trip: Trip; userId: string; userName: string }) {
  const ideas = useRows<Idea>('trip_ideas', '*', trip.id)
  const votes = useRows<Vote>('idea_votes', '*', trip.id)
  const comments = useRows<Comment>('idea_comments', '*', trip.id)
  const [note, setNote] = useState('')
  const score = (id: string) => (votes.rows ?? []).filter(v => v.idea_id === id).reduce((a, v) => a + v.value, 0)
  const sorted = [...(ideas.rows ?? [])].sort((a, b) => score(b.id) - score(a.id) || a.created_at.localeCompare(b.created_at))

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const title = String(new FormData(form).get('title') ?? '').trim()
    if (!title) return
    const { error } = await supabase.from('trip_ideas').insert({ trip_id: trip.id, author_id: userId, author_name: userName || 'Participante', title })
    if (error) { setNote('No se pudo guardar. ¿Has ejecutado fase16.sql?'); return }
    form.reset(); setNote(''); ideas.reload()
  }
  async function vote(idea: Idea, value: number) {
    const mine = (votes.rows ?? []).find(v => v.idea_id === idea.id && v.user_id === userId)
    if (mine?.value === value) await supabase.from('idea_votes').delete().match({ idea_id: idea.id, user_id: userId })
    else await supabase.from('idea_votes').upsert({ idea_id: idea.id, trip_id: trip.id, user_id: userId, value })
    votes.reload()
  }
  async function comment(e: FormEvent<HTMLFormElement>, idea: Idea) {
    e.preventDefault()
    const form = e.currentTarget
    const body = String(new FormData(form).get('body') ?? '').trim()
    if (!body) return
    const { error } = await supabase.from('idea_comments').insert({ idea_id: idea.id, trip_id: trip.id, author_id: userId, author_name: userName || 'Participante', body })
    if (!error) { form.reset(); comments.reload() }
  }
  async function toItinerary(idea: Idea) {
    const { error } = await supabase.from('itinerary_items').insert({ trip_id: trip.id, title: idea.title, notes: `Idea de ${idea.author_name}, ${score(idea.id)} votos` })
    setNote(error ? 'No se pudo pasar al itinerario.' : `«${idea.title}» ya está en el itinerario, sin día asignado.`)
  }

  return (
    <section className={card}>
      <h2 className="text-xl font-bold">💡 Ideas del grupo</h2>
      <p className="text-muted">Proponed planes, votad 👍👎 y comentad. Las ganadoras, al itinerario.</p>
      {(ideas.error || votes.error) && <p role="alert">{ideas.error || votes.error}</p>}
      {sorted.length === 0 && <p className="text-muted">Todavía no hay ideas. La primera manda.</p>}
      {sorted.map(idea => (
        <div key={idea.id} className="rounded-2xl bg-bg p-3">
          <p className="font-semibold">{idea.title} <span className="text-muted">· {idea.author_name}</span></p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button onClick={() => vote(idea, 1)} className={secondary}>👍 {(votes.rows ?? []).filter(v => v.idea_id === idea.id && v.value === 1).length}</button>
            <button onClick={() => vote(idea, -1)} className={secondary}>👎 {(votes.rows ?? []).filter(v => v.idea_id === idea.id && v.value === -1).length}</button>
            <button onClick={() => toItinerary(idea)} className="text-sea underline">Pasar al itinerario</button>
            {idea.author_id === userId && <button onClick={async () => { await supabase.from('trip_ideas').delete().eq('id', idea.id); ideas.reload() }} className="text-muted underline">Borrar</button>}
          </div>
          {(comments.rows ?? []).filter(c => c.idea_id === idea.id).map(c => (
            <p key={c.id} className="mt-1 text-sm"><strong>{c.author_name}:</strong> {c.body}</p>
          ))}
          <form onSubmit={e => comment(e, idea)} className="mt-2 flex gap-2">
            <input name="body" maxLength={500} placeholder="Comentar…" className={input} aria-label={`Comentar ${idea.title}`} />
            <button className={`${secondary} shrink-0`}>Comentar</button>
          </form>
        </div>
      ))}
      <form onSubmit={add} className="flex gap-2">
        <input name="title" maxLength={200} placeholder="Salir por Kazimierz el viernes…" className={input} aria-label="Nueva idea" />
        <button className={`${button} shrink-0`}>Proponer</button>
      </form>
      {note && <p role="status">{note}</p>}
    </section>
  )
}

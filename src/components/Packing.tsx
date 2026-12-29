import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { button, card, input } from './ui'

type Item = { id: string; title: string; body: string | null; done: boolean }

export default function Packing({ trip, userName }: { trip: Trip; userName: string }) {
  const { rows, error, reload } = useRows<Item & { kind: string }>('entries', '*', trip.id)
  const [note, setNote] = useState('')
  const items = (rows ?? []).filter(r => r.kind === 'packing')
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const title = String(new FormData(form).get('title') ?? '').trim()
    if (!title) return
    const { error } = await supabase.from('entries').insert({ trip_id: trip.id, kind: 'packing', title, body: userName || null })
    if (error) { setNote('No se pudo guardar. ¿Has ejecutado fase15.sql?'); return }
    form.reset(); setNote(''); reload()
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🧳 Equipaje compartido</h2>
      <p className="text-muted">Lo que lleva cada uno, para no duplicar cargadores ni botiquines.</p>
      {error && <p role="alert">{error}</p>}
      {items.map(i => (
        <p key={i.id} className="flex items-center justify-between gap-3">
          <label className="flex gap-2">
            <input type="checkbox" checked={i.done} onChange={async () => { await supabase.from('entries').update({ done: !i.done }).eq('id', i.id); reload() }} />
            <span className={i.done ? 'line-through text-muted' : ''}>{i.title}{i.body ? ` (${i.body})` : ''}</span>
          </label>
          <button onClick={async () => { await supabase.from('entries').delete().eq('id', i.id); reload() }} className="text-muted underline">Borrar</button>
        </p>
      ))}
      <form onSubmit={add} className="flex gap-2">
        <input name="title" maxLength={200} placeholder="Adaptador, botiquín, cartas…" className={input} aria-label="Cosa del equipaje" />
        <button className={`${button} shrink-0`}>Añadir</button>
      </form>
      {note && <p role="alert">{note}</p>}
    </section>
  )
}

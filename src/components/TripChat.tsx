import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { button, card, input } from './ui'

type Msg = { id: string; author_id: string | null; author_name: string; body: string; is_muse: boolean; created_at: string }

export default function TripChat({ trip, userId, userName }: { trip: Trip; userId: string; userName: string }) {
  const { rows, error, reload } = useRows<Msg>('trip_messages', '*', trip.id)
  const reactions = useRows<{ message_id: string; user_id: string; emoji: string }>('message_reactions', '*', trip.id)
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const msgs = [...(rows ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(-100)

  async function send(e: FormEvent) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    const { error } = await supabase.from('trip_messages').insert({ trip_id: trip.id, author_id: userId, author_name: userName || 'Participante', body })
    if (error) { setNote('No se pudo enviar. ¿Has ejecutado fase13.sql?'); return }
    setText(''); reload()
    if (/@muse\b/i.test(body)) {
      const prompt = body.replace(/@muse/i, '').trim() || 'Ayuda al grupo con este viaje'
      const { error: reqError } = await supabase.from('assistant_requests').insert({ trip_id: trip.id, kind: 'general', prompt })
      setNote(reqError ? 'Mensaje enviado, pero no se pudo crear la petición a Muse.' : '🤖 Muse lo ha recibido: responderá en Explorar con opciones y enlaces, y avisará con una notificación.')
    } else setNote('')
  }

  return (
    <section className={card}>
      <h2 className="text-xl font-bold">💬 Chat del grupo</h2>
      <p className="text-sm text-muted">Escribe <strong>@Muse</strong> y tu pregunta para pedirle una búsqueda sin salir del chat.</p>
      {error && <p role="alert">{error}</p>}
      <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
        {msgs.length === 0 && <p className="text-muted">Todavía no hay mensajes. Rompe el hielo.</p>}
        {msgs.map(m => (
          <div key={m.id} className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.author_id === userId ? 'ml-auto bg-sea text-white' : 'bg-bg'}`}>
            <p className="text-xs font-semibold opacity-80">{m.is_muse ? '🤖 Muse' : m.author_name} · {new Date(m.created_at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
            <p className="whitespace-pre-wrap break-words">{m.body}</p>
            <p className="mt-1 flex gap-2">
              {['👍', '❤️', '😂', '🎉'].map(emoji => {
                const n = (reactions.rows ?? []).filter(r => r.message_id === m.id && r.emoji === emoji).length
                const mine = (reactions.rows ?? []).some(r => r.message_id === m.id && r.emoji === emoji && r.user_id === userId)
                return <button key={emoji} aria-label={`Reaccionar ${emoji}`} className={mine ? 'font-bold underline' : 'opacity-70'} onClick={async () => {
                  if (mine) await supabase.from('message_reactions').delete().match({ message_id: m.id, user_id: userId, emoji })
                  else await supabase.from('message_reactions').insert({ message_id: m.id, trip_id: trip.id, user_id: userId, emoji })
                  reactions.reload()
                }}>{emoji}{n ? ` ${n}` : ''}</button>
              })}
            </p>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input value={text} onChange={e => setText(e.target.value)} maxLength={2000} placeholder="Mensaje… o @Muse busca alojamiento" className={input} aria-label="Mensaje del chat" />
        <button className={`${button} shrink-0`}>Enviar</button>
      </form>
      {note && <p role="status" className="text-sm">{note}</p>}
    </section>
  )
}

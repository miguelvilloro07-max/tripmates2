import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { button, card, input } from './ui'

type Contact = { id: string; user_id: string; user_name: string; contact_name: string; phone: string; note: string | null }

export default function Emergency({ trip, userId, userName }: { trip: Trip; userId: string; userName: string }) {
  const { rows, error, reload } = useRows<Contact>('emergency_contacts', '*', trip.id)
  const [note, setNote] = useState('')
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form)
    const { error } = await supabase.from('emergency_contacts').insert({
      trip_id: trip.id, user_id: userId, user_name: userName || 'Participante',
      contact_name: String(f.get('contact_name')).trim(), phone: String(f.get('phone')).trim(),
      note: String(f.get('note') ?? '').trim() || null,
    })
    if (error) { setNote('No se pudo guardar. ¿Has ejecutado fase17.sql?'); return }
    form.reset(); setNote(''); reload()
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🆘 Contactos de emergencia</h2>
      <p className="text-muted">Solo los ve el grupo. En Polonia, emergencias: <strong>112</strong>.</p>
      {error && <p role="alert">{error}</p>}
      {(rows ?? []).map(c => (
        <p key={c.id} className="flex flex-wrap justify-between gap-2">
          <span>{c.user_name} → {c.contact_name}{c.note ? ` (${c.note})` : ''}</span>
          <span><a href={`tel:${c.phone}`} className="text-sea underline">{c.phone}</a>
          {c.user_id === userId && <button onClick={async () => { await supabase.from('emergency_contacts').delete().eq('id', c.id); reload() }} className="ml-2 text-muted underline">Borrar</button>}</span>
        </p>
      ))}
      <form onSubmit={add} className="space-y-3">
        <label className="block">A quién avisar<input name="contact_name" required maxLength={80} placeholder="Mi madre" className={input} /></label>
        <label className="block">Teléfono<input name="phone" required maxLength={30} inputMode="tel" placeholder="+34 600 000 000" className={input} /></label>
        <label className="block">Nota<input name="note" maxLength={200} placeholder="Alergia a la penicilina" className={input} /></label>
        {note && <p role="alert">{note}</p>}
        <button className={button}>Guardar contacto</button>
      </form>
    </section>
  )
}

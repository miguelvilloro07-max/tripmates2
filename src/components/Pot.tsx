import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { eur, toCents } from '../lib/money'
import { button, card, input } from './ui'

type Entry = { id: string; user_id: string; user_name: string; kind: 'in' | 'out'; cents: number; concept: string; created_at: string }

export default function Pot({ trip, userId, userName }: { trip: Trip; userId: string; userName: string }) {
  const { rows, error, reload } = useRows<Entry>('pot_entries', '*', trip.id)
  const [note, setNote] = useState('')
  const all = [...(rows ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))
  const balance = all.reduce((a, e) => a + (e.kind === 'in' ? e.cents : -e.cents), 0)
  const put: Record<string, number> = {}
  for (const e of all) if (e.kind === 'in') put[e.user_name] = (put[e.user_name] ?? 0) + e.cents

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form)
    const cents = toCents(String(f.get('amount') ?? ''))
    if (!cents) { setNote('Importe no válido.'); return }
    const { error } = await supabase.from('pot_entries').insert({
      trip_id: trip.id, user_id: userId, user_name: userName || 'Participante',
      kind: String(f.get('kind')), cents, concept: String(f.get('concept') ?? '').trim(),
    })
    if (error) { setNote('No se pudo guardar. ¿Has ejecutado fase15.sql?'); return }
    form.reset(); setNote(''); reload()
  }

  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🪙 Bote común</h2>
      <p className="text-3xl font-bold">{eur(balance)} <span className="text-base font-semibold text-muted">en el bote</span></p>
      {Object.entries(put).map(([name, cents]) => <p key={name}>{name} ha puesto {eur(cents)}</p>)}
      {error && <p role="alert">{error}</p>}
      <form onSubmit={add} className="space-y-3">
        <label className="block">Movimiento
          <select name="kind" className={input}>
            <option value="in">Meto dinero al bote</option>
            <option value="out">Gasto común pagado del bote</option>
          </select>
        </label>
        <label className="block">Importe (€)<input name="amount" inputMode="decimal" required className={input} /></label>
        <label className="block">Concepto<input name="concept" required maxLength={120} placeholder="Premio de Revolut, taxi al aeropuerto…" className={input} /></label>
        {note && <p role="alert">{note}</p>}
        <button className={button}>Guardar en el bote</button>
      </form>
      {all.slice(0, 10).map(e => (
        <p key={e.id} className="flex justify-between gap-3 border-t border-line pt-2">
          <span>{e.kind === 'in' ? '➕' : '➖'} {e.concept} <span className="text-muted">({e.user_name})</span></span>
          <span>{e.kind === 'in' ? '+' : '−'}{eur(e.cents)}
            {e.user_id === userId && <button onClick={async () => { await supabase.from('pot_entries').delete().eq('id', e.id); reload() }} className="ml-2 text-muted underline">Borrar</button>}
          </span>
        </p>
      ))}
    </section>
  )
}

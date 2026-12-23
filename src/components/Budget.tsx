import { useState } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { eur, toCents } from '../lib/money'
import { categories } from './ExpenseForm'
import { card, input } from './ui'

export default function Budget({ trip, people, spent }: { trip: Trip; people: number; spent: Record<string, number> }) {
  const lines = useRows<{ category: string; cents: number }>('budget_lines', '*', trip.id)
  const [error, setError] = useState('')
  const planned = Object.fromEntries((lines.rows ?? []).map(l => [l.category, l.cents]))
  const total = trip.budget === null ? null : Math.round(trip.budget * 100)
  const real = Object.values(spent).reduce((a, b) => a + b, 0)
  const expected = Object.values(planned).reduce((a, b) => a + b, 0)
  const max = Math.max(1, ...categories.map(c => Math.max(spent[c] ?? 0, planned[c] ?? 0)))

  async function save(category: string, text: string) {
    const cents = toCents(text || '0')
    if (cents === null) return setError('Cantidad no válida.')
    if (cents === (planned[category] ?? 0)) return
    const { error } = await supabase.from('budget_lines').upsert({ trip_id: trip.id, category, cents }, { onConflict: 'trip_id,category' })
    setError(error ? 'No se pudo guardar.' : '')
    lines.reload()
  }

  return (
    <section className={card}>
      <h2 className="text-xl font-bold">Presupuesto</h2>
      {total === null
        ? <p className="text-muted">Sin presupuesto total. Añádelo al editar el viaje.</p>
        : <p>Total: {eur(total)} ({eur(Math.round(total / Math.max(1, people)))} por persona aprox.)</p>}
      <p>Previsto: {eur(expected)}. Real: {eur(real)}.</p>
      {total !== null && <p>Restante: {eur(total - real)}</p>}
      {total !== null && real > total && <p role="alert" className="font-bold">Habéis superado el presupuesto en {eur(real - total)}.</p>}
      {total !== null && real <= total && expected > total && <p role="alert">Lo previsto supera el presupuesto.</p>}
      {categories.map(c => {
        const s = spent[c] ?? 0, p = planned[c] ?? 0
        return (
          <div key={c} className="space-y-1">
            <label className="flex items-center justify-between gap-3"><span className="capitalize">{c}</span>
              <input key={p} inputMode="decimal" aria-label={`Previsto en ${c} (€)`} placeholder="Previsto €" defaultValue={p ? (p / 100).toFixed(2) : ''} onBlur={e => save(c, e.target.value)} className={`${input} !w-32`} />
            </label>
            <div className="h-3 rounded-full bg-bg" aria-hidden><div className={`h-3 rounded-full ${p && s > p ? 'bg-sun' : 'bg-sea'}`} style={{ width: `${(s / max) * 100}%` }} /></div>
            <p className="text-sm text-muted">Real {eur(s)}{p > 0 && ` de ${eur(p)}`}{p > 0 && s > p && <strong> (superado)</strong>}</p>
          </div>
        )
      })}
      {(error || lines.error) && <p role="alert">{error || lines.error}</p>}
    </section>
  )
}

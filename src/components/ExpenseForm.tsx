import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { allocate, convert, toCents } from '../lib/money'
import { today } from '../lib/proposals'
import { button, card, input, secondary } from './ui'

export const categories = ['transporte', 'alojamiento', 'comida', 'actividades', 'compras', 'otros']
const currencies = ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CZK', 'PLN', 'HUF', 'SEK', 'NOK', 'DKK', 'RON', 'TRY', 'MXN', 'BRL', 'CAD', 'AUD', 'CNY', 'THB', 'MAD']

export default function ExpenseForm({ trip, userId, people, onSaved }: { trip: Trip; userId: string; people: [string, string][]; onSaved: () => void }) {
  const [currency, setCurrency] = useState('EUR')
  const [day, setDay] = useState(today())
  const [rate, setRate] = useState({ value: '', date: '', source: 'manual' })
  const [mode, setMode] = useState('equal')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const noRate = () => setRate({ value: '', date: '', source: 'manual' })

  async function fetchRate() {
    setError('')
    try {
      const date = day < today() ? day : 'latest'
      const res = await fetch(`https://api.frankfurter.dev/v1/${date}?base=${currency}&symbols=EUR`, { signal: AbortSignal.timeout(10000) })
      const json = await res.json()
      if (!res.ok || !json.rates?.EUR) throw new Error()
      setRate({ value: Number(json.rates.EUR).toFixed(8), date: json.date, source: 'frankfurter' })
    } catch {
      setError('No hay tipo automático para esta moneda o fecha. Escríbelo a mano.')
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form)
    const text = (k: string) => String(f.get(k) ?? '').trim()
    const cents = toCents(text('amount'))
    const fx = currency === 'EUR' ? '1' : rate.value.replace(',', '.')
    if (!cents) return setError('Importe no válido (máximo 2 decimales).')
    if (!/^\d{1,9}(\.\d{1,8})?$/.test(fx) || !Number(fx)) return setError('Falta el tipo de cambio.')
    const who = people.map(([id]) => id).filter(id => f.getAll('who').includes(id))
    if (!who.length) return setError('Elige al menos un participante.')
    const weights = who.map(id => mode === 'equal' ? 1 : toCents(text(`w_${id}`) || '0') ?? NaN)
    const sum = weights.reduce((a, b) => a + b, 0)
    if (Number.isNaN(sum)) return setError('Revisa las cantidades del reparto.')
    if (mode === 'percent' && sum !== 10000) return setError('Los porcentajes deben sumar 100.')
    if (mode === 'amount' && sum !== cents) return setError(`Las cantidades deben sumar el importe (en ${currency}).`)
    const total = convert(cents, fx)
    const parts = allocate(total, weights)

    setBusy(true); setError('')
    const file = f.get('receipt') as File
    const path = file.size ? `${trip.id}/${crypto.randomUUID()}` : null
    const bucket = supabase.storage.from('receipts')
    if (path && (await bucket.upload(path, file)).error) {
      setBusy(false)
      return setError('No se pudo subir el justificante (imagen o PDF, máx. 5 MB).')
    }
    const { error } = await supabase.from('expenses').insert({
      trip_id: trip.id, concept: text('concept'), amount_cents: cents, currency, rate: fx,
      rate_date: currency === 'EUR' ? day : rate.date || day, rate_source: currency === 'EUR' ? 'eur' : rate.source,
      paid_by: text('paid_by'), day, category: text('category'), notes: text('notes') || null, receipt_path: path,
      shares: Object.fromEntries(who.map((id, i) => [id, parts[i]])),
    })
    setBusy(false)
    if (error) {
      if (path) await bucket.remove([path])
      return setError('No se pudo guardar el gasto.')
    }
    form.reset(); setCurrency('EUR'); setMode('equal'); noRate(); onSaved()
  }

  const preview = currency !== 'EUR' && Number(rate.value.replace(',', '.'))
  return (
    <details className={card}>
      <summary className="cursor-pointer font-bold">Añadir gasto</summary>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">Concepto<input name="concept" required maxLength={120} className={input} /></label>
        <label className="block">Importe<input name="amount" inputMode="decimal" required className={input} /></label>
        <label className="block">Moneda<select value={currency} onChange={e => { setCurrency(e.target.value); noRate() }} className={input}>{currencies.map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="block">Fecha<input type="date" required value={day} onChange={e => { setDay(e.target.value); noRate() }} className={input} /></label>
        {currency !== 'EUR' && (
          <div className="space-y-2">
            <label className="block">1 {currency} en EUR<input inputMode="decimal" value={rate.value} onChange={e => setRate({ value: e.target.value, date: day, source: 'manual' })} className={input} /></label>
            <button type="button" onClick={fetchRate} className={secondary}>Obtener tipo del BCE</button>
            {preview ? <p className="text-sm text-muted">{rate.source === 'manual' ? 'Tipo escrito a mano' : `Tipo de referencia del ${rate.date} (Frankfurter)`}. Tu banco puede aplicar otro.</p> : null}
          </div>
        )}
        <label className="block">Pagó<select name="paid_by" defaultValue={userId} className={input}>{people.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
        <label className="block">Categoría<select name="category" className={input}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="block">Reparto<select value={mode} onChange={e => setMode(e.target.value)} className={input}>
          <option value="equal">A partes iguales</option><option value="percent">Por porcentajes</option><option value="amount">Por cantidades</option>
        </select></label>
        <fieldset className="space-y-2">
          <legend>Participantes</legend>
          {people.map(([id, name]) => (
            <div key={id} className="flex items-center gap-3">
              <label className="flex flex-1 gap-2"><input type="checkbox" name="who" value={id} defaultChecked />{name}</label>
              {mode !== 'equal' && <input name={`w_${id}`} inputMode="decimal" aria-label={`Parte de ${name}`} placeholder={mode === 'percent' ? '%' : currency} className={`${input} !w-28`} />}
            </div>
          ))}
        </fieldset>
        <label className="block">Notas<textarea name="notes" maxLength={1000} className={input} /></label>
        <label className="block">Foto del ticket o justificante (opcional)<input name="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" capture="environment" className={input} /></label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className={button}>{busy ? 'Guardando…' : 'Guardar gasto'}</button>
      </form>
    </details>
  )
}

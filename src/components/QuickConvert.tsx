import { useState, type FormEvent } from 'react'
import type { Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { button, card, input } from './ui'

const currencies = ['PLN', 'EUR', 'USD', 'GBP', 'CZK', 'HUF', 'CHF']

export default function QuickConvert({ trip }: { trip: Trip }) {
  const members = useRows<{ user_id: string }>('trip_members', 'user_id', trip.id)
  const [result, setResult] = useState('')
  async function convert(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const amount = Number(String(f.get('amount')).replace(',', '.'))
    const from = String(f.get('from'))
    if (!amount) return
    try {
      const data = from === 'EUR' ? null : await (await fetch(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=EUR`, { signal: AbortSignal.timeout(10000) })).json()
      const eur = amount * (data ? data.rates.EUR : 1)
      const people = Math.max(members.rows?.length ?? 1, 1)
      setResult(`${amount.toLocaleString('es')} ${from} = ${eur.toLocaleString('es', { maximumFractionDigits: 2 })} € · ${(eur / people).toLocaleString('es', { maximumFractionDigits: 2 })} € por persona entre ${people}${data ? ` (tipo del ${data.date})` : ''}`)
    } catch { setResult('No se pudo convertir ahora mismo.') }
  }
  return (
    <form onSubmit={convert} className={card}>
      <h2 className="text-xl font-bold">💱 Conversor rápido</h2>
      <div className="flex gap-2">
        <input name="amount" inputMode="decimal" required placeholder="50" aria-label="Importe" className={input} />
        <select name="from" aria-label="Moneda" className={input}>{currencies.map(c => <option key={c}>{c}</option>)}</select>
        <button className={`${button} shrink-0`}>Convertir</button>
      </div>
      {result && <p role="status" className="font-semibold">{result}</p>}
    </form>
  )
}

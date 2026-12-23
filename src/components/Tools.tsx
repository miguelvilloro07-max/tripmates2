import { useState, type FormEvent } from 'react'
import { button, card, input } from './ui'

const get = async (url: string) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error()
  return res.json()
}

export function Weather({ city }: { city: string }) {
  const [text, setText] = useState<string[]>([])
  async function load() {
    setText(['Cargando…'])
    try {
      const place = (await get(`https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name: city, count: '1', language: 'es' })}`)).results[0]
      const { daily: d } = await get(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16`)
      setText([`${place.name}, ${place.country}`, ...d.time.map((t: string, i: number) =>
        `${new Date(`${t}T12:00`).toLocaleDateString('es', { day: 'numeric', month: 'short' })}: ${d.temperature_2m_min[i]} a ${d.temperature_2m_max[i]} °C, lluvia ${d.precipitation_probability_max[i] ?? '?'} %`)])
    } catch { setText(['No se pudo obtener la previsión para este destino.']) }
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">El tiempo</h2>
      <button onClick={load} className={button}>Ver previsión (16 días)</button>
      {text.map(t => <p key={t}>{t}</p>)}
      <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="text-sm underline">Weather data by Open-Meteo.com</a>
    </section>
  )
}

export function Converter() {
  const [result, setResult] = useState('')
  async function convert(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const [amount, from, to] = [Number(f.get('amount')), String(f.get('from')), String(f.get('to'))]
    try {
      const data = from === to ? null : await get(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`)
      const value = amount * (data ? data.rates[to] : 1)
      setResult(`${value.toLocaleString('es', { maximumFractionDigits: 2 })} ${to}${data ? `, tipo de referencia del ${data.date}` : ''}`)
    } catch { setResult('No se pudo convertir.') }
  }
  const options = ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CZK', 'PLN', 'HUF', 'SEK', 'NOK', 'DKK', 'TRY', 'MXN', 'THB'].map(c => <option key={c}>{c}</option>)
  return (
    <form onSubmit={convert} onChange={() => setResult('')} className={card}>
      <h2 className="text-xl font-bold">Conversor de monedas</h2>
      <input name="amount" type="number" min="0" step="0.01" required aria-label="Importe" className={input} />
      <div className="flex gap-3"><select name="from" aria-label="De" className={input}>{options}</select><select name="to" aria-label="A" defaultValue="USD" className={input}>{options}</select></div>
      <button className={button}>Convertir</button>
      <p role="status">{result}</p>
    </form>
  )
}

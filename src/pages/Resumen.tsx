import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import TripPage from '../components/TripPage'
import { Converter, Weather } from '../components/Tools'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { eur } from '../lib/money'
import { download } from '../lib/csv'
import { euro, today, type Proposal } from '../lib/proposals'
import { button, card, input, secondary } from '../components/ui'

type Row = Proposal & { kind: string; favorite: boolean; created_at: string }
type Expense = { concept: string; eur_cents: number; amount_cents: number; currency: string; rate: number; rate_date: string; day: string; category: string; paid_by: string; shares: Record<string, number>; created_at: string }
type Item = { title: string; day: string | null; start_time: string | null; notes: string | null; price: number | null; proposal_id: string | null }
type Poll = { question: string; deadline: string; created_at: string }
type Entry = { kind: string; title: string; due: string | null; done: boolean; created_at: string }
const money = (c: number) => (c / 100).toFixed(2).replace('.', ',')

function View({ trip }: { trip: Trip }) {
  const proposals = useRows<Row>('proposals', '*', trip.id)
  const expenses = useRows<Expense>('expenses', '*', trip.id)
  const items = useRows<Item>('itinerary_items', '*', trip.id)
  const polls = useRows<Poll>('polls', '*', trip.id)
  const entries = useRows<Entry>('entries', '*', trip.id)
  const docs = useRows<{ name: string; created_at: string }>('documents', '*', trip.id)
  const members = useRows<{ user_id: string; profiles: { name: string } | null }>('trip_members', 'user_id, profiles(name)', trip.id)
  const [pick, setPick] = useState('')
  const [error, setError] = useState('')
  const [seen] = useState(() => localStorage.getItem(`seen-${trip.id}`) ?? '')
  const [read, setRead] = useState(false)
  const navigate = useNavigate()

  const name = (id: string) => members.rows?.find(m => m.user_id === id)?.profiles?.name ?? 'Ex participante'
  const all = proposals.rows ?? []
  const spent = (expenses.rows ?? []).reduce((a, e) => a + e.eur_cents, 0)
  const left = trip.budget === null ? null : trip.budget - spent / 100
  const days = Math.round((Date.parse(trip.start_date) - Date.parse(today())) / 86400000)
  const tasks = entries.rows?.filter(e => e.kind === 'task') ?? []
  const soon = new Date(Date.now() + 3 * 86400000).toLocaleDateString('sv')

  const news = [
    ...all.map(p => [p.created_at, `Nueva propuesta: ${p.title}`]),
    ...(expenses.rows ?? []).map(e => [e.created_at, `Nuevo gasto: ${e.concept} (${eur(e.eur_cents)})`]),
    ...(polls.rows ?? []).map(p => [p.created_at, `Nueva votación: ${p.question}`]),
    ...(entries.rows ?? []).map(e => [e.created_at, `Añadido: ${e.title}`]),
    ...(docs.rows ?? []).map(d => [d.created_at, `Documento subido: ${d.name}`]),
  ].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 10)
  const reminders = [
    ...tasks.filter(t => !t.done && t.due && t.due <= soon).map(t => `Tarea ${t.due! < today() ? 'atrasada' : 'próxima'}: ${t.title}`),
    ...(polls.rows ?? []).filter(p => Date.parse(p.deadline) > Date.now() && Date.parse(p.deadline) < Date.now() + 3 * 86400000).map(p => `Votación a punto de cerrar: ${p.question}`),
  ]

  function random() {
    const options = all.filter(p => p.kind === 'activity' && !items.rows?.some(i => i.proposal_id === p.id))
    setPick(options.length ? options[Math.floor(Math.random() * options.length)].title : 'No quedan actividades guardadas sin planificar.')
  }
  function markRead() {
    if (news[0]) localStorage.setItem(`seen-${trip.id}`, news[0][0])
    setRead(true)
  }
  async function favorite(p: Row) {
    const { error } = await supabase.from('proposals').update({ favorite: !p.favorite }).eq('id', p.id)
    setError(error ? 'No se pudo guardar el favorito.' : '')
    proposals.reload()
  }
  async function duplicate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const { data, error } = await supabase.rpc('duplicate_trip', { t: trip.id, new_start: new FormData(e.currentTarget).get('start') })
    if (error) setError('No se pudo duplicar.')
    else navigate(`/viajes/${data}`)
  }


  // Presupuesto en vivo: los favoritos (★) son lo elegido por el grupo.
  const people = Math.max(members.rows?.length ?? 1, 1)
  const chosen = all.filter(p => p.favorite && p.price !== null)
  const perPerson = (p: Row) => {
    const personas = Number(p.data.personas)
    if (personas > 0) return p.price! / personas
    return p.kind === 'activity' ? p.price! : p.price! / people
  }
  const chosenPerPerson = chosen.reduce((a, p) => a + perPerson(p), 0)
  const kindLabel: Record<string, string> = { flight: 'Vuelos', stay: 'Alojamiento', activity: 'Actividades' }
  const byKind = ['flight', 'stay', 'activity'].map(kind => ({
    kind, total: chosen.filter(p => p.kind === kind).reduce((a, p) => a + perPerson(p), 0),
  })).filter(k => k.total > 0)

  function exportIcs() {
    const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
    const events = (items.rows ?? []).filter(i => i.day).map((i, n) => [
      'BEGIN:VEVENT', `UID:tripmates-${trip.id}-${n}@tripmates`,
      `DTSTART:${i.day!.replaceAll('-', '')}T${(i.start_time ?? '10:00').slice(0, 5).replace(':', '')}00`,
      `SUMMARY:${esc(i.title)}`, i.notes ? `DESCRIPTION:${esc(i.notes)}` : '', 'END:VEVENT',
    ].filter(Boolean).join('\r\n'))
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TripMates//ES', ...events, 'END:VCALENDAR'].join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    a.download = 'itinerario.ics'; a.click(); URL.revokeObjectURL(a.href)
  }

  async function favoritesToItinerary() {
    const planned = new Set((items.rows ?? []).map(i => i.proposal_id))
    const missing = chosen.filter(p => !planned.has(p.id))
    if (!missing.length) { setError('Los favoritos ya están en el itinerario.'); return }
    const { error } = await supabase.from('itinerary_items').insert(missing.map(p => ({
      trip_id: trip.id, title: p.title, price: p.price, proposal_id: p.id,
      notes: p.link ?? null,
    })))
    setError(error ? 'No se pudo pasar al itinerario.' : '')
    items.reload()
  }

  const loadError = proposals.error || entries.error || expenses.error
  return (
    <>
      {(error || loadError) && <p role="alert">{error || loadError}</p>}
      <section className={card}>
        <p className="text-3xl font-bold">{days > 0 ? `Faltan ${days} ${days === 1 ? 'día' : 'días'}` : today() <= trip.end_date ? '¡Ya estáis de viaje!' : 'Viaje terminado'}</p>
        <p>{members.rows?.length ?? 0} participantes. {items.rows?.filter(i => i.day).length ?? 0} planes en el itinerario. {all.length} propuestas guardadas.</p>
        <p>Gastado: {eur(spent)}{left !== null && `. Quedan ${euro(left)}`}. Tareas hechas: {tasks.filter(t => t.done).length} de {tasks.length}.</p>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold">Presupuesto en vivo</h2>
        {chosen.length === 0
          ? <p className="text-muted">Marca con ★ las opciones elegidas (vuelo, alojamiento, actividades) y aquí veréis cuánto va por persona.</p>
          : <>
              <p className="text-3xl font-bold">{euro(chosenPerPerson)} <span className="text-base font-semibold text-muted">por persona</span></p>
              {byKind.map(k => <p key={k.kind}>{kindLabel[k.kind]}: {euro(k.total)} por persona</p>)}
              {trip.budget !== null && <p>{chosenPerPerson <= trip.budget
                ? `Dentro del presupuesto de ${euro(trip.budget)} por persona: os quedan ${euro(trip.budget - chosenPerPerson)}.`
                : `Os pasáis del presupuesto de ${euro(trip.budget)} por persona por ${euro(chosenPerPerson - trip.budget)}.`}</p>}
              <p className="text-sm text-muted">Calculado con {people} participantes. En actividades el precio se cuenta por persona; en vuelos y alojamiento se reparte el total guardado.</p>
              <div className="flex flex-wrap gap-3">
                <button onClick={favoritesToItinerary} className={secondary}>Pasar favoritos al itinerario</button>
                <button disabled={!items.rows?.some(i => i.day)} onClick={exportIcs} className={secondary}>Exportar itinerario a calendario (.ics)</button>
              </div>
            </>}
      </section>
      <section className={card}>
        <h2 className="text-xl font-bold">Avisos</h2>
        {reminders.map((r, i) => <p key={i} className="font-semibold">{r}</p>)}
        {news.map(([at, text], i) => <p key={i} className={!read && at > seen ? 'font-bold' : 'text-muted'}>{!read && at > seen && '● '}{text}</p>)}
        <button onClick={markRead} className={secondary}>Marcar como leídos</button>
      </section>
      <section className={card}>
        <h2 className="text-xl font-bold">Favoritos y recomendaciones</h2>
        {left !== null && <p className="text-muted">★ marca favorito. «Cabe» compara el precio escrito con lo que queda ({euro(left)}); en vuelos, multiplicado por los participantes.</p>}
        {all.map(p => (
          <p key={p.id} className="flex justify-between gap-3">
            <span>{p.title}{p.price !== null && `, ${euro(p.price)}`}{left !== null && p.price !== null && p.price * (p.kind === 'flight' ? members.rows?.length ?? 1 : 1) <= left && ' (cabe)'}</span>
            <button aria-label="Favorito" aria-pressed={p.favorite} onClick={() => favorite(p)} className="text-xl">{p.favorite ? '★' : '☆'}</button>
          </p>
        ))}
        {left !== null && trip.budget! > 0 && left / trip.budget! < 0.2 && <p>Queda poco presupuesto: priorizad parques, miradores, playas y monumentos exteriores, y comprobad si son gratis.</p>}
        <button onClick={random} className={button}>Actividad al azar</button>
        {pick && <p role="status">{pick}</p>}
      </section>
      <Weather city={trip.destination} />
      <Converter />
      <section className={card}>
        <h2 className="text-xl font-bold">Exportar</h2>
        <div className="flex flex-wrap gap-3">
          <button disabled={!expenses.rows || !members.rows} className={secondary} onClick={() => download('gastos.csv', [
            ['Fecha', 'Concepto', 'Categoría', 'Importe', 'Moneda', 'Tipo', 'Fecha del tipo', 'EUR', 'Pagó', 'Reparto'],
            ...expenses.rows!.map(e => [e.day, e.concept, e.category, money(e.amount_cents), e.currency, String(e.rate), e.rate_date, money(e.eur_cents), name(e.paid_by), Object.entries(e.shares).map(([u, c]) => `${name(u)}: ${money(c)}`).join(', ')]),
          ])}>Gastos (CSV)</button>
          <button disabled={!items.rows} className={secondary} onClick={() => download('itinerario.csv', [
            ['Día', 'Hora', 'Actividad', 'Notas', 'Precio'],
            ...[...items.rows!].sort((a, b) => `${a.day ?? '9'}${a.start_time}`.localeCompare(`${b.day ?? '9'}${b.start_time}`)).map(i => [i.day ?? 'Pendiente', i.start_time?.slice(0, 5) ?? '', i.title, i.notes, i.price === null ? '' : String(i.price).replace('.', ',')]),
          ])}>Itinerario (CSV)</button>
        </div>
      </section>
      <form onSubmit={duplicate} className={card}>
        <h2 className="text-xl font-bold">Duplicar viaje</h2>
        <p className="text-muted">Copia propuestas, itinerario, tareas, notas, enlaces y previsión de gasto. No copia gastos, documentos, votaciones ni imagen.</p>
        <label className="block">Nueva fecha de salida<input name="start" type="date" required className={input} /></label>
        <button className={secondary}>Duplicar</button>
      </form>
    </>
  )
}
export default function Resumen() {
  return <TripPage title="Resumen">{t => <View key={t.id} trip={t} />}</TripPage>
}

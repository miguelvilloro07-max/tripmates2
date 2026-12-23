import { useState, type FormEvent } from 'react'
import TripPage from '../components/TripPage'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { suggest, type Candidate, type Slot } from '../lib/logic'
import { euro, type Proposal } from '../lib/proposals'
import { button, card, input, secondary } from '../components/ui'

type Item = {
  id: string; day: string | null; start_time: string | null; title: string; notes: string | null; category: string | null
  proposal_id: string | null; lat: number | null; lon: number | null; price: number | null; position: number
}
const label = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })

function tripDays(t: Trip) {
  const days: string[] = []
  for (let d = Date.parse(t.start_date); d <= Date.parse(t.end_date) && days.length < 60; d += 86400000) days.push(new Date(d).toISOString().slice(0, 10))
  return days
}

function Plan({ trip }: { trip: Trip }) {
  const items = useRows<Item>('itinerary_items', '*', trip.id)
  const proposals = useRows<Proposal & { kind: string }>('proposals', '*', trip.id)
  const polls = useRows<{ poll_options: { id: string; proposal_id: string | null }[]; votes: { option_id: string }[] }>('polls', '*, poll_options(*), votes(*)', trip.id, 'votes')
  const [preview, setPreview] = useState<{ plan: Slot[]; left: number }>()
  const [perDay, setPerDay] = useState(3)
  const [error, setError] = useState('')
  const days = tripDays(trip)
  const all = [...items.rows ?? []].sort((a, b) => a.position - b.position || (a.start_time ?? '').localeCompare(b.start_time ?? ''))
  const inDay = (d: string | null) => all.filter(i => (i.day && days.includes(i.day) ? i.day : null) === d)
  const unplanned = (proposals.rows ?? []).filter(p => p.kind === 'activity' && !all.some(i => i.proposal_id === p.id))

  async function run(query: PromiseLike<{ error: unknown }>) {
    const { error } = await query
    setError(error ? 'No se pudo guardar.' : '')
    await items.reload()
    return !error
  }
  const table = () => supabase.from('itinerary_items')
  const update = (id: string, values: Partial<Item>) => run(table().update(values).eq('id', id))
  const fromProposal = (p: Proposal) => ({
    title: p.title, proposal_id: p.id, category: p.data.categoria ?? null, price: p.price,
    lat: p.data.lat ? Number(p.data.lat) : null, lon: p.data.lon ? Number(p.data.lon) : null,
  })

  async function move(list: Item[], i: number, step: number) {
    const next = [...list]
    ;[next[i], next[i + step]] = [next[i + step], next[i]]
    for (const [position, item] of next.entries()) await update(item.id, { position })
  }
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>
    const ok = await run(table().insert({ trip_id: trip.id, title: f.title.trim(), day: f.day || null, start_time: f.time || null, notes: f.notes || null, price: f.price ? Number(f.price) : null, position: all.length }))
    if (ok) form.reset()
  }
  function propose() {
    const votes = (id: string | null) => (polls.rows ?? []).reduce((n, p) => n + p.votes.filter(v => p.poll_options.some(o => o.id === v.option_id && o.proposal_id === id && id)).length, 0)
    const hours = (id: string | null) => proposals.rows?.find(p => p.id === id)?.data.horario ?? ''
    const places: Candidate[] = [
      ...unplanned.map(p => ({ ...fromProposal(p), category: p.data.categoria ?? '' })),
      ...inDay(null).map(i => ({ ...i, category: i.category ?? '' })),
    ].map(p => ({ ...p, votes: votes(p.proposal_id), hours: hours(p.proposal_id) }))
    const planned = all.filter(i => i.day && days.includes(i.day))
    const result = suggest(days, places, perDay, trip.budget, planned, planned.reduce((n, i) => n + Number(i.price ?? 0), 0))
    setPreview({ plan: result.plan, left: result.left.length })
  }
  async function accept() {
    let position = all.length
    for (const s of preview!.plan) {
      const values = { day: s.day, start_time: s.start_time, position: position++ }
      const ok = s.id ? await update(s.id, values)
        : await run(table().insert({ ...values, trip_id: trip.id, title: s.title, category: s.category, proposal_id: s.proposal_id, lat: s.lat, lon: s.lon, price: s.price }))
      if (!ok) return
    }
    setPreview(undefined)
  }

  const dayOptions = <><option value="">Pendiente</option>{days.map(d => <option key={d} value={d}>{label(d)}</option>)}</>
  return (
    <>
      {(error || items.error) && <p role="alert">{error || items.error}</p>}
      <section className={card}>
        <h2 className="text-xl font-bold">Sugerir itinerario</h2>
        <label className="block">Planes por día
          <select value={perDay} onChange={e => setPerDay(Number(e.target.value))} className={input}><option value={2}>2, tranquilo</option><option value={3}>3, normal</option><option value={4}>4, intenso</option></select>
        </label>
        <p className="text-sm text-muted">Prioriza lo votado, agrupa por cercanía y respeta los horarios sencillos de OpenStreetMap. Las horas son orientativas. El presupuesto solo cuenta precios conocidos.</p>
        <button onClick={propose} disabled={!items.rows || !proposals.rows || !polls.rows} className={button}>Preparar propuesta</button>
        {preview && (
          <>
            {preview.plan.map((s, i) => (
              <p key={i} className="flex justify-between gap-3 border-t border-line pt-2">
                <span>{label(s.day)}, {s.start_time}: {s.title}{!s.hours && ' (horario sin confirmar)'}</span>
                <button onClick={() => setPreview({ ...preview, plan: preview.plan.filter(x => x !== s) })} className="text-muted underline">Quitar</button>
              </p>
            ))}
            <p>{preview.plan.length ? `Sin colocar: ${preview.left}.` : 'No hay nada que se pueda colocar. Guarda actividades en Explorar.'}</p>
            <div className="flex gap-3">
              {preview.plan.length > 0 && <button onClick={accept} className={button}>Guardar</button>}
              <button onClick={() => setPreview(undefined)} className={secondary}>Descartar</button>
            </div>
          </>
        )}
      </section>

      {[...days, null].map(d => {
        const list = inDay(d)
        return (
          <section key={d ?? 'pending'} className={card}>
            <h2 className="text-xl font-bold first-letter:uppercase">{d ? label(d) : 'Pendientes'}</h2>
            {!list.length && (d || !unplanned.length) && <p className="text-muted">Nada todavía.</p>}
            {list.map((i, n) => (
              <div key={i.id} className="space-y-2 border-t border-line pt-3">
                <p className="font-bold">{i.title}{i.price !== null && `, ${euro(Number(i.price))}`}</p>
                {i.lat !== null && <a className="text-sea underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${i.lat}&mlon=${i.lon}#map=17/${i.lat}/${i.lon}`}>Ver ubicación</a>}
                <div className="flex gap-2">
                  <select aria-label="Día" value={d ?? ''} onChange={e => update(i.id, { day: e.target.value || null, position: all.length })} className={input}>{dayOptions}</select>
                  <input aria-label="Hora" type="time" defaultValue={i.start_time?.slice(0, 5)} key={i.start_time} onBlur={e => update(i.id, { start_time: e.target.value || null })} className={input} />
                </div>
                <textarea aria-label="Notas" placeholder="Notas" maxLength={1000} defaultValue={i.notes ?? ''} key={`n${i.notes}`} onBlur={e => update(i.id, { notes: e.target.value || null })} className={input} />
                <div className="flex gap-2">
                  <button aria-label="Subir" disabled={n === 0} onClick={() => move(list, n, -1)} className={`${secondary} disabled:opacity-40`}>↑</button>
                  <button aria-label="Bajar" disabled={n === list.length - 1} onClick={() => move(list, n, 1)} className={`${secondary} disabled:opacity-40`}>↓</button>
                  <button onClick={() => confirm('¿Quitar del itinerario?') && run(table().delete().eq('id', i.id))} className="text-muted underline">Quitar</button>
                </div>
              </div>
            ))}
            {!d && unplanned.map(p => (
              <p key={p.id} className="flex justify-between gap-3">
                {p.title}
                <button onClick={() => run(table().insert({ ...fromProposal(p), trip_id: trip.id, position: all.length }))} className={secondary}>Añadir</button>
              </p>
            ))}
          </section>
        )
      })}

      <form onSubmit={add} className={card}>
        <h2 className="text-xl font-bold">Añadir a mano</h2>
        <label className="block">Actividad<input name="title" required maxLength={200} className={input} /></label>
        <label className="block">Día<select name="day" className={input}>{dayOptions}</select></label>
        <label className="block">Hora<input name="time" type="time" className={input} /></label>
        <label className="block">Precio (€, si lo sabes)<input name="price" type="number" min="0" step="0.01" className={input} /></label>
        <label className="block">Notas<textarea name="notes" maxLength={1000} className={input} /></label>
        <button className={button}>Añadir</button>
      </form>
    </>
  )
}

export default function Itinerario() {
  return <TripPage title="Itinerario">{t => <Plan key={t.id} trip={t} />}</TripPage>
}

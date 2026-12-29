import { useState, type FormEvent } from 'react'
import { useRows } from '../lib/useRows'
import { supabase } from '../lib/supabase'
import { euro, type Proposal } from '../lib/proposals'
import { card } from './ui'

type Props = { items?: Proposal[]; error: string; reload: () => void; labels: Record<string, string>; max?: string; tripId?: string }

export default function SavedList({ items, error, reload, labels, max, tripId }: Props) {
  const [compare, setCompare] = useState<string[]>([])
  const comments = useRows<{ id: string; proposal_id: string; author_name: string; body: string }>('proposal_comments', '*', tripId ?? '')
  const chosen = (items ?? []).filter(p => compare.includes(p.id))
  const toggle = (id: string) => setCompare(c => c.includes(id) ? c.filter(x => x !== id) : c.length >= 3 ? c : [...c, id])
  async function remove(id: string) {
    if (!confirm('¿Borrar esta propuesta para todo el grupo?')) return
    const { error } = await supabase.from('proposals').delete().eq('id', id)
    if (error) alert('No se pudo borrar.')
    else reload()
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">Guardado en el viaje</h2>
      {error && <p role="alert">{error}</p>}
      {items?.length === 0 && <p className="text-muted">Todavía no hay nada guardado.</p>}
      <ul className="space-y-4">
        {items?.map(p => (
          <li key={p.id} className="break-words border-t border-line pt-4">
            <h3 className="font-bold">{p.title}</h3>
            <p className="text-sm text-muted">{p.source === 'google' ? 'Automático (Google Flights vía SerpApi)' : p.source === 'osm' ? 'Automático (OpenStreetMap)' : 'Introducido a mano'}</p>
            {p.price !== null && (
              <p>
                {labels.price}: {euro(p.price)}
                {Number(p.data.personas) > 0 && ` (${euro(p.price / Number(p.data.personas))} por persona, calculado)`}
                {max && p.price > Number(max) && <strong> Supera tu máximo</strong>}
              </p>
            )}
            {Object.entries(labels).map(([k, label]) => p.data[k] && <p key={k} className="whitespace-pre-wrap">{label}: {p.data[k]}</p>)}
            <div className="mt-2 flex flex-wrap gap-4">
              <label className="text-sea"><input type="checkbox" checked={compare.includes(p.id)} onChange={() => toggle(p.id)} /> Comparar</label>
              {p.link && <a href={p.link} target="_blank" rel="noreferrer" className="text-sea underline">Abrir enlace</a>}
              {tripId && p.price !== null && <button onClick={async () => {
                const { error } = await supabase.from('price_watches').insert({ trip_id: tripId, proposal_id: p.id, title: p.title, link: p.link, last_price: p.price })
                alert(error ? 'No se pudo vigilar. ¿Has ejecutado fase11.sql?' : 'Precio vigilado: Muse lo revisará cada semana y avisará si cambia.')
              }} className="text-sea underline">Vigilar precio</button>}
              <button onClick={() => remove(p.id)} className="text-muted underline">Borrar</button>
            </div>
            {(comments.rows ?? []).filter(c => c.proposal_id === p.id).map(c => <p key={c.id} className="mt-1 text-sm"><strong>{c.author_name}:</strong> {c.body}</p>)}
            {tripId && <form className="mt-2 flex gap-2" onSubmit={async (e: FormEvent<HTMLFormElement>) => {
              e.preventDefault()
              const form = e.currentTarget
              const body = String(new FormData(form).get('body') ?? '').trim()
              if (!body) return
              const { data } = await supabase.auth.getUser()
              const { error } = await supabase.from('proposal_comments').insert({ proposal_id: p.id, trip_id: tripId, author_id: data.user?.id, author_name: data.user?.email?.split('@')[0] ?? 'Participante', body })
              if (error) alert('No se pudo comentar. ¿Has ejecutado fase17.sql?')
              else { form.reset(); comments.reload() }
            }}>
              <input name="body" maxLength={500} placeholder="Comentar esta opción…" aria-label={`Comentar ${p.title}`} className="w-full rounded-xl border border-line bg-bg px-3 py-2" />
              <button className="shrink-0 text-sea underline">Comentar</button>
            </form>}
          </li>
        ))}
      </ul>
      {chosen.length >= 2 && (
        <div className="overflow-x-auto">
          <h3 className="font-bold">Comparador</h3>
          <table className="mt-2 w-full text-sm">
            <thead><tr><th className="text-left p-2"></th>{chosen.map(p => <th key={p.id} className="text-left p-2">{p.title}</th>)}</tr></thead>
            <tbody>
              <tr><td className="p-2 font-semibold">{labels.price}</td>{chosen.map(p => <td key={p.id} className="p-2">{p.price === null ? '—' : euro(p.price)}{p.price !== null && Number(p.data.personas) > 0 ? ` (${euro(p.price / Number(p.data.personas))}/persona)` : ''}</td>)}</tr>
              {Object.entries(labels).filter(([k]) => k !== 'price').map(([k, label]) => (
                <tr key={k}><td className="p-2 font-semibold">{label}</td>{chosen.map(p => <td key={p.id} className="p-2">{p.data[k] || '—'}</td>)}</tr>
              ))}
              <tr><td className="p-2 font-semibold">Enlace</td>{chosen.map(p => <td key={p.id} className="p-2">{p.link ? <a href={p.link} target="_blank" rel="noreferrer" className="text-sea underline">Ver y reservar</a> : '—'}</td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
      {chosen.length === 1 && <p className="text-sm text-muted">Marca otra opción para compararlas lado a lado (máximo 3).</p>}
    </section>
  )
}

import { supabase } from '../lib/supabase'
import { euro, type Proposal } from '../lib/proposals'
import { card } from './ui'

type Props = { items?: Proposal[]; error: string; reload: () => void; labels: Record<string, string>; max?: string; tripId?: string }

export default function SavedList({ items, error, reload, labels, max, tripId }: Props) {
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
            <div className="mt-2 flex gap-4">
              {p.link && <a href={p.link} target="_blank" rel="noreferrer" className="text-sea underline">Abrir enlace</a>}
              {tripId && p.price !== null && <button onClick={async () => {
                const { error } = await supabase.from('price_watches').insert({ trip_id: tripId, proposal_id: p.id, title: p.title, link: p.link, last_price: p.price })
                alert(error ? 'No se pudo vigilar. ¿Has ejecutado fase11.sql?' : 'Precio vigilado: Muse lo revisará cada semana y avisará si cambia.')
              }} className="text-sea underline">Vigilar precio</button>}
              <button onClick={() => remove(p.id)} className="text-muted underline">Borrar</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

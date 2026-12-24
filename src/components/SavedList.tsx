import { supabase } from '../lib/supabase'
import { flightLinks, stayLinks, type Search } from '../lib/links'
import { euro, type Proposal } from '../lib/proposals'
import { card } from './ui'

type Props = { items?: Proposal[]; error: string; reload: () => void; labels: Record<string, string>; max?: string }

export default function SavedList({ items, error, reload, labels, max }: Props) {
  function reopenSearch(p: Proposal) {
    const s: Search = {
      from: p.data.search_from ?? '',
      to: p.data.search_to ?? '',
      start: p.data.search_start ?? '',
      end: p.data.search_end ?? '',
      people: p.data.search_people ?? '1',
      max: p.data.search_max ?? '',
      direct: p.data.search_direct === 'true',
      rooms: p.data.search_rooms ?? '1',
    }
    if (!s.to || !s.start || !s.end) return []
    return p.kind === 'flight' ? flightLinks(s) : p.kind === 'stay' ? stayLinks(s) : []
  }

  function openAll(urls: string[]) {
    for (const url of urls) window.open(url, '_blank', 'noopener,noreferrer')
  }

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
            <p className="text-sm text-muted">{p.data.live_offer === 'true' ? `Oferta consultada con ${p.data.live_provider ?? 'un proveedor'}` : p.data.saved_search === 'true' ? 'Búsqueda guardada' : p.source === 'osm' ? 'Automático (OpenStreetMap)' : 'Introducido a mano'}</p>
            {(p.data.saved_search === 'true' || p.data.live_offer === 'true') && (
              <p className="mt-1 text-sm text-muted">
                {p.data.search_from && `${p.data.search_from} → `}
                {p.data.search_to}
                {' · '}
                {new Date(`${p.data.search_start}T12:00:00`).toLocaleDateString('es')}
                {' – '}
                {new Date(`${p.data.search_end}T12:00:00`).toLocaleDateString('es')}
                {' · '}
                {p.data.search_people} {p.kind === 'flight' ? 'pasajeros' : 'huéspedes'}
                {p.kind === 'stay' && p.data.search_rooms && ` · ${p.data.search_rooms} hab.`}
                {p.data.search_direct === 'true' && ' · Directos'}
                {p.data.search_max && ` · Máx. ${euro(Number(p.data.search_max))} por persona`}
              </p>
            )}
            {p.price !== null && (
              <p>
                {labels.price}: {euro(p.price)}
                {Number(p.data.personas) > 0 && ` (${euro(p.price / Number(p.data.personas))} por persona, calculado)`}
                {max && p.price > Number(max) && <strong> Supera tu máximo</strong>}
              </p>
            )}
            {Object.entries(labels).map(([k, label]) => p.data[k] && <p key={k} className="whitespace-pre-wrap">{label}: {p.data[k]}</p>)}
            <div className="mt-2 flex gap-4">
              {p.data.saved_search === 'true' && reopenSearch(p).map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noreferrer" className="text-sea underline">{name}</a>
              ))}
              {p.link && <a href={p.link} target="_blank" rel="noreferrer" className="text-sea underline">{p.data.live_offer === 'true' ? 'Comparar fuera' : 'Abrir enlace'}</a>}
              {p.data.saved_search === 'true' && reopenSearch(p).length > 1 && (
                <button onClick={() => openAll(reopenSearch(p).map(([, url]) => url))} className="text-sea underline">Abrir las 3</button>
              )}
              <button onClick={() => remove(p.id)} className="text-muted underline">Borrar</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

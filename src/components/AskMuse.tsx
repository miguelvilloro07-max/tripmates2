import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { button, card, input } from './ui'
import { euro } from '../lib/proposals'

type Proposal = { id: string; title: string; link: string | null; price: number | null; data: Record<string, string> }

type Request = {
  id: string
  kind: 'flight' | 'stay' | 'activity' | 'general'
  prompt: string
  status: 'pending' | 'working' | 'done' | 'error'
  answer: string | null
  created_at: string
}

const statusLabel: Record<Request['status'], string> = {
  pending: '⏳ Pendiente: Muse lo verá en su próxima revisión',
  working: '🔎 Muse está en ello',
  done: '✅ Hecho: mira las propuestas del viaje',
  error: '⚠️ No se pudo completar',
}

export default function AskMuse({ trip }: { trip: Trip }) {
  const [items, setItems] = useState<Request[]>([])
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    const { data, error } = await supabase
      .from('assistant_requests')
      .select('id, kind, prompt, status, answer, created_at')
      .eq('trip_id', trip.id)
      .order('created_at', { ascending: false })
      .limit(10)
    if (error) setMessage('Aún no está activado: falta ejecutar fase10.sql en Supabase.')
    else setItems(data as Request[])
    const { data: props } = await supabase.from('proposals').select('id, title, link, price, data').eq('trip_id', trip.id).order('created_at')
    if (props) setProposals(props as Proposal[])
  }, [trip.id])

  useEffect(() => {
    reload()
    const channel = supabase.channel(`assistant-requests-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'assistant_requests' }, reload)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [reload])

  async function ask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setBusy(true); setMessage('')
    const { error } = await supabase.from('assistant_requests').insert({
      trip_id: trip.id,
      kind: String(data.get('kind')),
      prompt: String(data.get('prompt')).trim(),
    })
    setBusy(false)
    if (error) setMessage(`No se pudo enviar: ${error.message}`)
    else {
      form.reset()
      setMessage('Petición enviada. Muse dejará los resultados como propuestas de este viaje.')
      reload()
    }
  }

  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🤖 Pedir a Muse</h2>
      <p className="text-sm text-muted">
        Escribe qué buscáis y Muse hará la búsqueda de verdad (vuelos, alojamiento o planes),
        comparando opciones para el grupo. Los resultados aparecerán como propuestas del viaje para votarlas.
        No es instantáneo: Muse revisa las peticiones periódicamente.
      </p>
      <form onSubmit={ask} className="space-y-4">
        <label>Tipo
          <select name="kind" defaultValue="stay" className={input}>
            <option value="stay">Alojamiento</option>
            <option value="flight">Vuelos</option>
            <option value="activity">Actividades</option>
            <option value="general">Otra cosa del viaje</option>
          </select>
        </label>
        <label>Qué quieres que busque
          <textarea
            name="prompt"
            required
            minLength={3}
            maxLength={1000}
            rows={3}
            placeholder={`Ej.: alojamiento en ${trip.destination} para 8 con cancelación gratis y cocina, lo más barato posible`}
            className={input}
          />
        </label>
        <button disabled={busy} className={button}>{busy ? 'Enviando…' : 'Pedir a Muse'}</button>
      </form>
      {message && <p role="status" className="font-semibold">{message}</p>}
      {items.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-bold">Peticiones recientes</h3>
          {items.map(item => (
            <div key={item.id} className="border-t border-line pt-3">
              <p>{item.prompt}</p>
              <p className="text-sm text-muted">
                {statusLabel[item.status]} · {new Date(item.created_at).toLocaleString('es')}
              </p>
              {item.answer && <p className="mt-1 whitespace-pre-wrap text-sm">{item.answer}</p>}
              {proposals.filter(p => p.data?.request_id === item.id).length > 0 && (
                <ul className="mt-2 space-y-2">
                  {proposals.filter(p => p.data?.request_id === item.id).map(p => (
                    <li key={p.id} className="rounded-xl border border-line p-3">
                      <p className="font-semibold">{p.title}</p>
                      {p.price !== null && <p className="text-sm text-muted">{euro(p.price)} por persona</p>}
                      {p.link && <a href={p.link} target="_blank" rel="noreferrer" className="text-sea underline">Ver y reservar</a>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

import { useState, type FormEvent } from 'react'
import TripPage from '../components/TripPage'
import { supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { button, card, input, secondary } from '../components/ui'

type Entry = { id: string; kind: string; title: string; body: string | null; url: string | null; assignee: string | null; due: string | null; done: boolean; priority: string }
type Doc = { id: string; category: string; name: string; path: string }
type Member = { user_id: string; profiles: { name: string } | null }
const sections = { task: 'Tareas', note: 'Notas compartidas', link: 'Enlaces útiles' }
const rank: Record<string, number> = { alta: 0, media: 1, baja: 2 }

function View({ trip }: { trip: Trip }) {
  const entries = useRows<Entry>('entries', '*', trip.id)
  const docs = useRows<Doc>('documents', '*', trip.id)
  const members = useRows<Member>('trip_members', 'user_id, profiles(name)', trip.id)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const name = (id: string | null) => members.rows?.find(m => m.user_id === id)?.profiles?.name ?? 'Sin responsable'
  const bucket = supabase.storage.from('documents')

  async function run(query: PromiseLike<{ error: unknown }>) {
    const { error } = await query
    setError(error ? 'No se pudo guardar.' : '')
    entries.reload(); docs.reload()
    return !error
  }
  async function add(e: FormEvent<HTMLFormElement>, kind: string) {
    e.preventDefault()
    const form = e.currentTarget
    const values = Object.fromEntries([...new FormData(form)].filter(([, v]) => v !== ''))
    if (await run(supabase.from('entries').insert({ ...values, kind, trip_id: trip.id }))) form.reset()
  }
  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form), file = f.get('file') as File
    if (file.size > 10485760) return setError('Máximo 10 MB.')
    const path = `${trip.id}/${crypto.randomUUID()}`
    setBusy(true)
    if ((await bucket.upload(path, file)).error) setError('No se pudo subir. Solo PDF, JPG, PNG o WebP.')
    else if (await run(supabase.from('documents').insert({ trip_id: trip.id, path, name: file.name.slice(0, 200), category: f.get('category') }))) form.reset()
    else await bucket.remove([path])
    setBusy(false)
  }
  async function open(path: string) {
    const tab = window.open('', '_blank')
    const { data } = await bucket.createSignedUrl(path, 300)
    if (data && tab) tab.location.href = data.signedUrl
    else { tab?.close(); setError('No se pudo abrir.') }
  }
  async function removeDoc(d: Doc) {
    if (!confirm('¿Borrar el documento para todos?')) return
    if ((await bucket.remove([d.path])).error) return setError('No se pudo borrar.')
    run(supabase.from('documents').delete().eq('id', d.id))
  }

  return (
    <>
      {(error || entries.error) && <p role="alert">{error || entries.error}</p>}
      {(Object.keys(sections) as (keyof typeof sections)[]).map(kind => (
        <section key={kind} className={card}>
          <h2 className="text-xl font-bold">{sections[kind]}</h2>
          {entries.rows?.filter(x => x.kind === kind)
            .sort((a, b) => Number(a.done) - Number(b.done) || rank[a.priority] - rank[b.priority] || (a.due ?? '9').localeCompare(b.due ?? '9'))
            .map(x => (
              <div key={x.id} className="flex items-start gap-3 break-words border-t border-line pt-3">
                {kind === 'task' && <input type="checkbox" aria-label="Hecha" checked={x.done} onChange={() => run(supabase.from('entries').update({ done: !x.done }).eq('id', x.id))} />}
                <div className="min-w-0 flex-1">
                  {x.url ? <a href={x.url} target="_blank" rel="noreferrer" className="text-sea underline">{x.title}</a> : <p className={x.done ? 'line-through' : 'font-semibold'}>{x.title}</p>}
                  {kind === 'task' && <p className="text-sm text-muted">{name(x.assignee)}, prioridad {x.priority}{x.due && `, límite ${new Date(x.due).toLocaleDateString('es')}`}</p>}
                  {x.body && <p className="whitespace-pre-wrap">{x.body}</p>}
                </div>
                <button onClick={() => confirm('¿Borrar?') && run(supabase.from('entries').delete().eq('id', x.id))} className="text-muted underline">Borrar</button>
              </div>
            ))}
          <form onSubmit={e => add(e, kind)} className="space-y-3">
            <input name="title" required maxLength={200} aria-label="Título" placeholder="Título" className={input} />
            {kind === 'note' && <textarea name="body" maxLength={4000} aria-label="Nota" placeholder="Nota" className={input} />}
            {kind === 'link' && <input name="url" type="url" pattern="https?://.+" required aria-label="Enlace" placeholder="https://" className={input} />}
            {kind === 'task' && <>
              <select name="assignee" aria-label="Responsable" className={input}><option value="">Sin responsable</option>{members.rows?.map(m => <option key={m.user_id} value={m.user_id}>{name(m.user_id)}</option>)}</select>
              <label className="block">Fecha límite<input name="due" type="date" className={input} /></label>
              <select name="priority" aria-label="Prioridad" defaultValue="media" className={input}>{Object.keys(rank).map(p => <option key={p}>{p}</option>)}</select>
            </>}
            <button className={secondary}>Añadir</button>
          </form>
        </section>
      ))}
      <section className={card}>
        <h2 className="text-xl font-bold">Documentos</h2>
        {docs.rows?.map(d => (
          <p key={d.id} className="flex flex-wrap justify-between gap-3 break-all">
            <button onClick={() => open(d.path)} className="text-sea underline">{d.name}</button>
            <span>{d.category} <button onClick={() => removeDoc(d)} className="text-muted underline">Borrar</button></span>
          </p>
        ))}
        <form onSubmit={upload} className="space-y-3">
          <select name="category" aria-label="Tipo" className={input}>{['reserva', 'billete', 'confirmación', 'entrada', 'otro'].map(c => <option key={c}>{c}</option>)}</select>
          <input name="file" type="file" required accept="application/pdf,image/jpeg,image/png,image/webp" className={input} />
          <button disabled={busy} className={button}>{busy ? 'Subiendo…' : 'Subir (máx. 10 MB)'}</button>
        </form>
      </section>
    </>
  )
}
export default function Organizar() {
  return <TripPage title="Tareas y documentos">{t => <View key={t.id} trip={t} />}</TripPage>
}

import { useEffect, useState, type FormEvent } from 'react'
import { privateUrl, supabase, type Trip } from '../lib/supabase'
import { useRows } from '../lib/useRows'
import { today } from '../lib/proposals'
import { button, card, input } from './ui'

type Photo = { id: string; author_id: string; author_name: string; path: string; caption: string | null; day: string; created_at: string }

export default function Diary({ trip, userId, userName }: { trip: Trip; userId: string; userName: string }) {
  const { rows, error, reload } = useRows<Photo>('trip_photos', '*', trip.id)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [note, setNote] = useState('')
  const photos = [...(rows ?? [])].sort((a, b) => `${a.day}${a.created_at}`.localeCompare(`${b.day}${b.created_at}`))

  useEffect(() => {
    let gone = false
    for (const p of photos) if (!urls[p.id]) privateUrl('trip-photos', p.path).then(u => { if (!gone && u) setUrls(prev => ({ ...prev, [p.id]: u })) })
    return () => { gone = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows])

  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form)
    const file = f.get('photo') as File
    if (!file?.size) return
    const path = `${trip.id}/${crypto.randomUUID()}`
    const bucket = supabase.storage.from('trip-photos')
    if ((await bucket.upload(path, file)).error) { setNote('No se pudo subir la foto (imagen, máx. 10 MB). ¿Has ejecutado fase14.sql?'); return }
    const { error } = await supabase.from('trip_photos').insert({
      trip_id: trip.id, author_id: userId, author_name: userName || 'Participante', path,
      caption: String(f.get('caption') ?? '').trim() || null, day: String(f.get('day') || today()),
    })
    if (error) { await bucket.remove([path]); setNote('No se pudo guardar. ¿Has ejecutado fase14.sql?'); return }
    form.reset(); setNote(''); reload()
  }

  async function remove(p: Photo) {
    if (!confirm('¿Borrar esta foto para todo el grupo?')) return
    const { error } = await supabase.from('trip_photos').delete().eq('id', p.id)
    if (!error) await supabase.storage.from('trip-photos').remove([p.path])
    reload()
  }

  const byDay = [...new Set(photos.map(p => p.day))]
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">📸 Fotos y diario</h2>
      {error && <p role="alert">{error}</p>}
      {photos.length === 0 && <p className="text-muted">Todavía no hay fotos. La primera, en el aeropuerto.</p>}
      {byDay.map(day => (
        <div key={day}>
          <h3 className="font-bold">{new Date(day).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.filter(p => p.day === day).map(p => (
              <figure key={p.id} className="overflow-hidden rounded-2xl bg-bg">
                {urls[p.id] ? <img src={urls[p.id]} alt={p.caption ?? 'Foto del viaje'} className="aspect-square w-full object-cover" /> : <div className="aspect-square w-full" />}
                <figcaption className="p-2 text-sm">
                  {p.caption && <span className="block">{p.caption}</span>}
                  <span className="text-muted">{p.author_name}</span>
                  {p.author_id === userId && <button onClick={() => remove(p)} className="ml-2 text-muted underline">Borrar</button>}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      ))}
      <form onSubmit={upload} className="space-y-3">
        <label className="block">Foto<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" required className={input} /></label>
        <label className="block">Frase del día<input name="caption" maxLength={300} placeholder="Primer pierogi, no será el último" className={input} /></label>
        <label className="block">Día<input name="day" type="date" defaultValue={today()} className={input} /></label>
        {note && <p role="alert">{note}</p>}
        <button className={button}>Subir foto</button>
      </form>
    </section>
  )
}

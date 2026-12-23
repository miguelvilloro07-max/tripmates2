import { useState, type FormEvent } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { button, card, input, secondary } from './ui'

export default function TripForm({ trip, onDone, onCancel }: { trip?: Trip; onDone: () => void; onCancel: () => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [start, setStart] = useState(trip?.start_date ?? '')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const text = (k: string) => String(form.get(k) ?? '').trim()
    if (text('end_date') < text('start_date')) return setError('La fecha de regreso debe ser igual o posterior a la salida.')
    if (text('budget') && Number(text('budget')) < 0) return setError('El presupuesto no puede ser negativo.')
    const values = {
      name: text('name'), destination: text('destination'), start_date: text('start_date'), end_date: text('end_date'),
      budget: text('budget') ? Number(text('budget')) : null, description: text('description') || null,
    }
    const file = form.get('image') as File
    if (file.size > 2097152) return setError('La imagen debe pesar menos de 2 MB.')
    setBusy(true); setError('')
    const query = trip ? supabase.from('trips').update(values).eq('id', trip.id) : supabase.from('trips').insert(values)
    const { data, error } = await query.select().single()
    if (error) { setBusy(false); return setError('No se pudo guardar. Revisa los datos y la conexión.') }
    if (file.size) {
      const path = `${data.id}/${crypto.randomUUID()}`
      const images = supabase.storage.from('trip-images')
      const up = await images.upload(path, file)
      if (up.error) alert('El viaje se guardó, pero la imagen no. Usa JPG, PNG o WebP.')
      else {
        await supabase.from('trips').update({ image_path: path }).eq('id', data.id)
        if (trip?.image_path) await images.remove([trip.image_path])
      }
    }
    onDone()
  }

  return (
    <form onSubmit={submit} className={card}>
      <h2 className="text-xl font-bold">{trip ? 'Editar viaje' : 'Nuevo viaje'}</h2>
      <label className="block">Nombre<input name="name" required maxLength={80} defaultValue={trip?.name} className={input} /></label>
      <label className="block">Destino<input name="destination" required maxLength={80} defaultValue={trip?.destination} className={input} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Salida<input name="start_date" type="date" required value={start} onChange={e => setStart(e.target.value)} className={input} /></label>
        <label>Regreso<input name="end_date" type="date" required min={start} defaultValue={trip?.end_date} className={input} /></label>
      </div>
      <label className="block">Presupuesto total (€)<input name="budget" type="number" min="0" step="0.01" defaultValue={trip?.budget ?? ''} className={input} /></label>
      <label className="block">Descripción<textarea name="description" maxLength={2000} defaultValue={trip?.description ?? ''} className={input} /></label>
      <label className="block">Imagen (opcional)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" className={input} /></label>
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-3">
        <button disabled={busy} className={button}>{busy ? 'Guardando…' : 'Guardar viaje'}</button>
        <button type="button" onClick={onCancel} className={secondary}>Cancelar</button>
      </div>
    </form>
  )
}

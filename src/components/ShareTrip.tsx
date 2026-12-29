import { useState } from 'react'
import { supabase, type Trip } from '../lib/supabase'
import { card, secondary } from './ui'

export default function ShareTrip({ trip, reload }: { trip: Trip & { share_token?: string | null }; reload: () => void }) {
  const [copied, setCopied] = useState(false)
  const [note, setNote] = useState('')
  const link = trip.share_token ? `${location.origin}${import.meta.env.BASE_URL}#/compartido/${trip.share_token}` : ''
  async function set(token: string | null) {
    const { error } = await supabase.from('trips').update({ share_token: token }).eq('id', trip.id)
    setNote(error ? 'No se pudo. ¿Has ejecutado fase15.sql?' : '')
    setCopied(false); reload()
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">🔗 Compartir en solo lectura</h2>
      <p className="text-muted">Un enlace para enseñar el plan —fechas, ciudades, itinerario y alojamiento elegido— sin que puedan tocar nada ni ver gastos.</p>
      {link
        ? <>
            <p className="break-all rounded-xl bg-bg px-3 py-2 text-sm">{link}</p>
            <div className="flex flex-wrap gap-3">
              <button className={secondary} onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}>{copied ? 'Copiado' : 'Copiar enlace'}</button>
              <button className={secondary} onClick={() => set(crypto.randomUUID())}>Enlace nuevo</button>
              <button className={secondary} onClick={() => set(null)}>Dejar de compartir</button>
            </div>
          </>
        : <button className={secondary} onClick={() => set(crypto.randomUUID())}>Crear enlace para compartir</button>}
      {note && <p role="alert">{note}</p>}
    </section>
  )
}

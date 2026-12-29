import { useState } from 'react'
import type { Trip } from '../lib/supabase'
import { button, card, secondary } from './ui'

export default function InviteShare({ trip }: { trip: Trip }) {
  const [copied, setCopied] = useState(false)
  const link = `${location.origin}${import.meta.env.BASE_URL}#/unirse/${trip.invite_code}`
  const message = `¡Únete a nuestro viaje «${trip.name}» en TripMates! ✈️\n\n1. Abre este enlace: ${link}\n2. Crea tu cuenta o inicia sesión.\n3. Entrarás directamente al viaje para votar planes, ver gastos y chatear.\n\nSi quieres, instala la app desde el navegador para tenerla en tu pantalla de inicio.`
  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: `Viaje ${trip.name} en TripMates`, text: message, url: link }); return } catch { /* cancelado */ }
    }
    await navigator.clipboard.writeText(message)
    setCopied(true)
  }
  return (
    <section className={card}>
      <h2 className="text-xl font-bold">📲 Invitar a tus amigos</h2>
      <p className="text-muted">Un solo enlace: lo abren, crean su cuenta y entran directamente a este viaje. Desde ahí pueden instalar TripMates en su pantalla de inicio.</p>
      <div className="flex flex-wrap gap-3">
        <button onClick={share} className={button}>Compartir invitación</button>
        <a className={secondary} target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(message)}`}>Enviar por WhatsApp</a>
        <button className={secondary} onClick={() => navigator.clipboard.writeText(message).then(() => setCopied(true))}>{copied ? 'Mensaje copiado' : 'Copiar mensaje'}</button>
      </div>
      <p className="break-all rounded-xl bg-bg px-3 py-2 text-sm">{link}</p>
      {trip.invite_expires && <p className="text-sm text-muted">El enlace vale hasta el {new Date(trip.invite_expires).toLocaleDateString('es', { day: 'numeric', month: 'long' })}.</p>}
    </section>
  )
}

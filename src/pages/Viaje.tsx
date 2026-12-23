import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import TripForm from '../components/TripForm'
import { useTrips } from '../hooks/useData'
import { privateUrl, supabase, type Trip } from '../lib/supabase'
import { button, card, secondary } from '../components/ui'

type Member = { user_id: string; profiles: { name: string } | null }

function Detail({ trip, userId, reload }: { trip: Trip; userId: string; reload: () => void }) {
  const [editing, setEditing] = useState(false)
  const [members, setMembers] = useState<Member[]>([])
  const [image, setImage] = useState('')
  const [copied, setCopied] = useState(false)
  const navigate = useNavigate()
  const owner = trip.owner_id === userId
  const link = `${location.origin}${import.meta.env.BASE_URL}#/unirse/${trip.invite_code}`

  const loadMembers = useCallback(async () => {
    const { data } = await supabase.from('trip_members').select('user_id, profiles(name)').eq('trip_id', trip.id)
    if (data) setMembers(data as unknown as Member[])
  }, [trip.id])
  // "trip" cambia con cada recarga en tiempo real (también al entrar o salir alguien)
  useEffect(() => { loadMembers() }, [trip, loadMembers])
  useEffect(() => {
    setImage('')
    let url = '', gone = false
    if (trip.image_path) privateUrl('trip-images', trip.image_path).then(u => { url = u; if (!gone) setImage(u) })
    return () => { gone = true; if (url) URL.revokeObjectURL(url) }
  }, [trip.image_path])

  async function invite(revoke_it: boolean) {
    if (!confirm(revoke_it ? '¿Anular la invitación actual?' : '¿Crear un código nuevo? El anterior dejará de valer.')) return
    const { error } = await supabase.rpc('renew_invite', { t: trip.id, revoke_it })
    if (error) alert('No se pudo cambiar. ¿Has ejecutado fase8.sql?')
    setCopied(false)
  }

  async function removeTrip() {
    if (!confirm('¿Eliminar este viaje para todos?')) return
    // Primero los archivos: sin el viaje ya no habría permiso para borrarlos
    for (const name of ['trip-images', 'documents', 'receipts']) {
      const bucket = supabase.storage.from(name)
      const { data, error } = await bucket.list(trip.id, { limit: 1000 })
      if (error || (data.length && (await bucket.remove(data.map(f => `${trip.id}/${f.name}`))).error))
        return alert('No se pudieron borrar los archivos. El viaje no se ha eliminado.')
    }
    const { error } = await supabase.from('trips').delete().eq('id', trip.id)
    if (error) alert('No se pudo eliminar.')
    else navigate('/viajes')
  }
  async function removeMember(id: string) {
    if (!confirm(id === userId ? '¿Salir del viaje?' : '¿Expulsar a esta persona?')) return
    const { error } = await supabase.from('trip_members').delete().match({ trip_id: trip.id, user_id: id })
    if (error) return alert('No se pudo completar.')
    if (id === userId) navigate('/viajes')
    else { reload(); loadMembers() }
  }

  if (editing) return <TripForm trip={trip} onDone={() => { setEditing(false); reload() }} onCancel={() => setEditing(false)} />
  return (
    <>
      {image && <img src={image} alt={trip.destination} className="mb-5 h-52 w-full rounded-3xl object-cover" />}
      <h1 className="text-3xl font-bold">{trip.name}</h1>
      <section className={card}>
        <p>{trip.destination}</p>
        <p>Del {new Date(trip.start_date).toLocaleDateString('es')} al {new Date(trip.end_date).toLocaleDateString('es')}</p>
        {trip.budget !== null && <p>Presupuesto: {trip.budget.toLocaleString('es', { style: 'currency', currency: 'EUR' })}</p>}
        {trip.description && <p className="whitespace-pre-wrap">{trip.description}</p>}
        <div className="flex gap-3">
          <button onClick={() => setEditing(true)} className={secondary}>Editar</button>
          {owner
            ? <button onClick={removeTrip} className={secondary}>Eliminar viaje</button>
            : <button onClick={() => removeMember(userId)} className={secondary}>Salir del viaje</button>}
        </div>
      </section>
      <Link to={`/explorar?viaje=${trip.id}`} className={`${button} mt-6 inline-block`}>Vuelos, alojamientos y actividades</Link>
      <div className="mt-3 flex flex-wrap gap-3">
        <Link to="votaciones" relative="path" className={secondary}>Votaciones</Link>
        <Link to="itinerario" relative="path" className={secondary}>Itinerario</Link>
        <Link to={`/gastos?viaje=${trip.id}`} className={secondary}>Gastos</Link>
        {[['resumen', 'Resumen y avisos'], ['mapa', 'Mapa'], ['organizar', 'Tareas y documentos']].map(([to, text]) => <Link key={to} to={to} relative="path" className={secondary}>{text}</Link>)}
      </div>
      <section className={card}>
        <h2 className="text-xl font-bold">Participantes</h2>
        <ul className="space-y-2">
          {members.map(m => (
            <li key={m.user_id} className="flex justify-between">
              {m.profiles?.name}{m.user_id === trip.owner_id && ' (creador)'}
              {owner && m.user_id !== userId && <button onClick={() => removeMember(m.user_id)} className="text-muted underline">Expulsar</button>}
            </li>
          ))}
        </ul>
        <p>Código de invitación: <strong className="select-all">{trip.invite_code}</strong></p>
        <p className="select-all break-all text-muted">{link}</p>
        <button className={button} onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}>
          {copied ? 'Enlace copiado' : 'Copiar enlace'}
        </button>
        {trip.invite_expires && <p>{Date.parse(trip.invite_expires) > Date.now() ? `Válida hasta el ${new Date(trip.invite_expires).toLocaleString('es')}` : 'Invitación caducada o anulada.'}</p>}
        {owner && <div className="flex flex-wrap gap-3">
          <button onClick={() => invite(false)} className={secondary}>Nuevo código (7 días)</button>
          <button onClick={() => invite(true)} className={secondary}>Anular invitación</button>
        </div>}
      </section>
    </>
  )
}

function Loader({ userId }: { userId: string }) {
  const { id } = useParams()
  const { trips, error, reload } = useTrips()
  const trip = trips?.find(t => t.id === id)
  if (trip) return <Detail key={trip.id} trip={trip} userId={userId} reload={reload} />
  return <p>{error || (trips ? 'Este viaje no existe o ya no participas en él.' : 'Cargando…')}</p>
}

export default function Viaje() {
  return <RequireAuth>{s => <Loader userId={s.user.id} />}</RequireAuth>
}

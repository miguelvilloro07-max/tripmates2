import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarDays, ClipboardCheck, Compass, Copy, Map, ReceiptText, Trash2, UserPlus, Users, Vote, type LucideIcon } from 'lucide-react'
import RequireAuth from '../components/RequireAuth'
import TripForm from '../components/TripForm'
import Legs from '../components/Legs'
import TripChat from '../components/TripChat'
import Countdown from '../components/Countdown'
const Diary = lazy(() => import('../components/Diary'))
const Pot = lazy(() => import('../components/Pot'))
import TravelMode from '../components/TravelMode'
const ShareTrip = lazy(() => import('../components/ShareTrip'))
const Packing = lazy(() => import('../components/Packing'))
const Ideas = lazy(() => import('../components/Ideas'))
import Alerts from '../components/Alerts'
import FinalSummary from '../components/FinalSummary'
import Routes from '../components/Routes'
import WeatherLegs from '../components/WeatherLegs'
import QuickConvert from '../components/QuickConvert'
import TripSearch from '../components/TripSearch'
import OfflinePack from '../components/OfflinePack'
import Backup from '../components/Backup'
import Welcome from '../components/Welcome'
import InviteShare from '../components/InviteShare'
import { imagenPolonia } from '../assets/polonia'
const Emergency = lazy(() => import('../components/Emergency'))
const BudgetSimulator = lazy(() => import('../components/BudgetSimulator'))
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
    for (const name of ['trip-images', 'documents', 'receipts', 'trip-photos']) {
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
      <section className="relative overflow-hidden rounded-[2rem] bg-[#0f5f59] text-white">
        {(image || /polonia|varsovia|cracovia/i.test(`${trip.name} ${trip.destination}`) ? imagenPolonia : '') && <img src={image || imagenPolonia} alt="" className="absolute inset-0 size-full object-cover opacity-25" />}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0f5f59] via-[#0f5f59]/90 to-transparent" />
        <div className="relative p-6 sm:p-8">
          <p className="flex items-center gap-2 text-sm font-semibold text-sun"><Map size={16} aria-hidden />{trip.destination}</p>
          <h1 className="mt-2 text-3xl font-bold">{trip.name}</h1>
          <p className="mt-3 flex items-center gap-2 text-white/85">
            <CalendarDays size={17} aria-hidden />
            {new Date(trip.start_date).toLocaleDateString('es', { day: 'numeric', month: 'long' })}
            {' - '}
            {new Date(trip.end_date).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          {trip.budget !== null && <p className="mt-2 text-sm text-white/75">Presupuesto: {trip.budget.toLocaleString('es', { style: 'currency', currency: 'EUR' })}</p>}
        </div>
      </section>

      {trip.description && <p className="mt-5 whitespace-pre-wrap rounded-2xl border border-line bg-card p-5 text-muted">{trip.description}</p>}

      <Welcome />
      <InviteShare trip={trip} />
      <TripSearch trip={trip} />
      <Alerts trip={trip} />
      <TravelMode trip={trip} />
      <FinalSummary trip={trip} />
      <Countdown trip={trip} />
      <div className="mt-6"><Legs trip={trip} /></div>
      <Routes trip={trip} />
      <WeatherLegs trip={trip} />
      <QuickConvert trip={trip} />
      <OfflinePack trip={trip} />
      <Backup trip={trip} />
      <section className="mt-6">
        <h2 className="text-xl font-bold">Organizar viaje</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {([
            ['itinerario', 'Itinerario', CalendarDays],
            ['votaciones', 'Votaciones', Vote],
            [`/gastos?viaje=${trip.id}`, 'Gastos', ReceiptText],
            [`/explorar?viaje=${trip.id}`, 'Explorar', Compass],
            ['mapa', 'Mapa', Map],
            ['tareas', 'Tareas', ClipboardCheck],
            ['organizar', 'Notas y documentos', ClipboardCheck],
          ] as [string, string, LucideIcon][]).map(([to, text, Icon]) => (
            <Link key={text} to={String(to)} relative={String(to).startsWith('/') ? undefined : 'path'} className="flex min-h-24 flex-col justify-between rounded-2xl border border-line bg-card p-4 transition-transform hover:-translate-y-0.5">
              <Icon className="text-sea" size={22} aria-hidden />
              <span className="mt-4 font-semibold">{text}</span>
            </Link>
          ))}
        </div>
      </section>

      <Suspense fallback={null}><BudgetSimulator trip={trip} /></Suspense>
      <Suspense fallback={null}><Emergency trip={trip} userId={userId} userName={members.find(m => m.user_id === userId)?.profiles?.name ?? ''} /></Suspense>
      <Suspense fallback={null}><Ideas trip={trip} userId={userId} userName={members.find(m => m.user_id === userId)?.profiles?.name ?? ''} /></Suspense>
      <Suspense fallback={null}><Pot trip={trip} userId={userId} userName={members.find(m => m.user_id === userId)?.profiles?.name ?? ''} /></Suspense>
      <Suspense fallback={null}><Packing trip={trip} userName={members.find(m => m.user_id === userId)?.profiles?.name ?? ''} /></Suspense>
      <Suspense fallback={null}><ShareTrip trip={trip} reload={reload} /></Suspense>
      <Suspense fallback={null}><Diary trip={trip} userId={userId} userName={members.find(m => m.user_id === userId)?.profiles?.name ?? ''} /></Suspense>
      <TripChat trip={trip} userId={userId} userName={members.find(m => m.user_id === userId)?.profiles?.name ?? ''} />
      <section className={card}>
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Users size={20} aria-hidden />Participantes <span className="text-muted">({members.length})</span></h2>
          {owner && <UserPlus className="text-sea" size={20} aria-hidden />}
        </div>
        <ul className="space-y-2">
          {members.map(m => (
            <li key={m.user_id} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2">
              <span>{m.profiles?.name}{m.user_id === trip.owner_id && <span className="ml-2 text-xs text-sea">Creador</span>}</span>
              {owner && m.user_id !== userId && <button onClick={() => removeMember(m.user_id)} className="text-sm text-muted underline">Expulsar</button>}
            </li>
          ))}
        </ul>
        <div className="rounded-2xl border border-dashed border-line p-4">
          <p className="text-sm text-muted">Código de invitación</p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <strong className="select-all text-xl tracking-widest">{trip.invite_code}</strong>
            <button className={`${secondary} shrink-0`} onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}>
              <Copy size={16} className="inline mr-2" aria-hidden />{copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
        {trip.invite_expires && <p>{Date.parse(trip.invite_expires) > Date.now() ? `Válida hasta el ${new Date(trip.invite_expires).toLocaleString('es')}` : 'Invitación caducada o anulada.'}</p>}
        {owner && <div className="flex flex-wrap gap-3">
          <button onClick={() => invite(false)} className={secondary}>Nuevo código (7 días)</button>
          <button onClick={() => invite(true)} className={secondary}>Anular invitación</button>
        </div>}
      </section>
      <section className="mt-6 flex flex-wrap gap-3">
        <button onClick={() => setEditing(true)} className={secondary}>Editar viaje</button>
        <button onClick={() => window.print()} className={secondary}>Imprimir / guardar PDF</button>
        {owner
          ? <button onClick={removeTrip} className="flex items-center gap-2 rounded-full border border-red-300 px-4 py-2 text-red-700"><Trash2 size={16} aria-hidden />Eliminar viaje</button>
          : <button onClick={() => removeMember(userId)} className="rounded-full border border-red-300 px-4 py-2 text-red-700">Salir del viaje</button>}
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

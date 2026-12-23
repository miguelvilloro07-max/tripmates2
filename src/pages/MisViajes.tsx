import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, Plus, Ticket } from 'lucide-react'
import RequireAuth from '../components/RequireAuth'
import TripForm from '../components/TripForm'
import { useTrips } from '../hooks/useData'
import { privateUrl, type Trip } from '../lib/supabase'
import { button, input, secondary } from '../components/ui'

function TripCard({ trip }: { trip: Trip }) {
  const [image, setImage] = useState('')
  useEffect(() => {
    let url = ''
    let gone = false
    if (trip.image_path) privateUrl('trip-images', trip.image_path).then(result => {
      url = result
      if (!gone) setImage(result)
    })
    return () => { gone = true; if (url) URL.revokeObjectURL(url) }
  }, [trip.image_path])
  const today = new Date().toISOString().slice(0, 10)
  const past = trip.end_date < today
  const active = trip.start_date <= today && trip.end_date >= today
  return (
    <Link to={`/viajes/${trip.id}`} className="group block overflow-hidden rounded-3xl border border-line bg-card transition-transform hover:-translate-y-0.5">
      {image
        ? <img src={image} alt="" className="h-36 w-full object-cover" />
        : <div className="flex h-36 items-end bg-[linear-gradient(135deg,#0f766e,#0f5f59)] p-5">
            <CalendarDays className="text-sun" size={30} aria-hidden />
          </div>}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-sea">{trip.destination}</p>
            <h2 className="mt-1 text-xl font-bold">{trip.name}</h2>
          </div>
          {(active || past) && <span className={`rounded-full px-3 py-1 text-xs font-bold ${past ? 'bg-line text-muted' : 'bg-sun text-[#132f38]'}`}>{past ? 'Finalizado' : 'En curso'}</span>}
        </div>
        <p className="mt-3 flex items-center gap-2 text-sm text-muted">
          <CalendarDays size={16} aria-hidden />
          {new Date(trip.start_date).toLocaleDateString('es', { day: 'numeric', month: 'short' })}
          {' - '}
          {new Date(trip.end_date).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>
      </div>
    </Link>
  )
}

function List() {
  const { trips, error, reload } = useTrips()
  const [creating, setCreating] = useState(false)
  const [section, setSection] = useState<'upcoming' | 'past'>('upcoming')
  const navigate = useNavigate()
  function join(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    navigate(`/unirse/${String(new FormData(e.currentTarget).get('code')).trim()}`)
  }
  const today = new Date().toISOString().slice(0, 10)
  const upcoming = trips?.filter(trip => trip.end_date >= today) ?? []
  const past = trips?.filter(trip => trip.end_date < today) ?? []
  const visible = section === 'upcoming' ? upcoming : past
  return (
    <>
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-sea">Tus planes</p>
          <h1 className="mt-1 text-3xl font-bold">Mis viajes</h1>
        </div>
        {!creating && <button onClick={() => setCreating(true)} className={`${button} shrink-0`}><Plus size={18} className="inline mr-2" aria-hidden />Crear</button>}
      </header>
      {creating
        ? <TripForm onDone={() => { setCreating(false); reload() }} onCancel={() => setCreating(false)} />
        : null}
      <form onSubmit={join} className="mt-5 flex items-center gap-2 rounded-2xl border border-line bg-card p-2">
        <Ticket className="ml-2 shrink-0 text-muted" size={19} aria-hidden />
        <input name="code" required aria-label="Código de invitación" placeholder="Tengo un código" className="min-w-0 flex-1 border-0 bg-transparent px-2 py-2 outline-none" />
        <button className={secondary}>Unirme</button>
      </form>
      {error && <p role="alert" className="mt-4 rounded-2xl border border-line bg-card p-4">{error}</p>}
      {trips && (
        <div className="mt-6 flex gap-2 border-b border-line">
          <button onClick={() => setSection('upcoming')} aria-pressed={section === 'upcoming'} className={`border-b-2 px-4 pb-3 text-sm font-bold ${section === 'upcoming' ? 'border-sea text-sea' : 'border-transparent text-muted'}`}>
            Próximos y actuales ({upcoming.length})
          </button>
          <button onClick={() => setSection('past')} aria-pressed={section === 'past'} className={`border-b-2 px-4 pb-3 text-sm font-bold ${section === 'past' ? 'border-sea text-sea' : 'border-transparent text-muted'}`}>
            Pasados ({past.length})
          </button>
        </div>
      )}
      {trips?.length === 0 && <section className="mt-6 rounded-3xl border border-dashed border-line p-8 text-center">
        <Ticket className="mx-auto text-sea" size={40} aria-hidden />
        <h2 className="mt-4 text-xl font-bold">Todavía no tienes viajes</h2>
        <p className="mt-2 text-muted">Crea el primero o únete con un código de invitación.</p>
      </section>}
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {visible.map(trip => (
          <li key={trip.id}>
            <TripCard trip={trip} />
          </li>
        ))}
      </ul>
    </>
  )
}

export default function MisViajes() {
  return <RequireAuth>{() => <List />}</RequireAuth>
}

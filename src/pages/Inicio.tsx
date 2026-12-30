import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Compass, MapPin, Plus, Users, Wallet } from 'lucide-react'
import { useSession, useTrips } from '../hooks/useData'
import { fondoCabecera } from '../assets/fondo'

function NextTrip() {
  const { trips } = useTrips()
  const today = new Date().toISOString().slice(0, 10)
  const next = trips?.find(t => t.end_date >= today)
  if (!next) return <Empty />
  const days = Math.ceil((Date.parse(next.start_date) - Date.parse(today)) / 86400000)
  const status = days > 1 ? `Faltan ${days} días` : days === 1 ? 'Falta 1 día' : days === 0 ? '¡Hoy empieza!' : 'En curso'
  return (
    <>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-sun">{status}</p>
      <h2 className="mt-2 text-3xl font-bold">{next.destination}</h2>
      <p className="mt-2 text-white/75">{next.name}</p>
      <p className="mt-4 flex items-center gap-2 text-sm text-white/90">
        <CalendarDays size={17} aria-hidden />
        {new Date(next.start_date).toLocaleDateString('es', { day: 'numeric', month: 'long' })}
        {' - '}
        {new Date(next.end_date).toLocaleDateString('es', { day: 'numeric', month: 'long' })}
      </p>
      <Link to={`/viajes/${next.id}`} className="mt-6 inline-flex items-center gap-2 rounded-full bg-sun px-5 py-3 font-bold text-[#132f38]">
        Abrir viaje <ArrowRight size={18} aria-hidden />
      </Link>
    </>
  )
}

function Empty() {
  return (
    <>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-sun">Próxima aventura</p>
      <h2 className="mt-2 text-3xl font-bold">Aún no hay destino</h2>
      <p className="mt-2 max-w-sm text-white/75">Crea un viaje o únete a uno con el código de tus amigos.</p>
      <Link to="/viajes" className="mt-6 inline-flex items-center gap-2 rounded-full bg-sun px-5 py-3 font-bold text-[#132f38]">
        Planificar viaje <ArrowRight size={18} aria-hidden />
      </Link>
    </>
  )
}

export default function Inicio() {
  const session = useSession()
  return (
    <>
      <header>
        <p className="text-sm font-semibold text-sea">TripMates</p>
        <h1 className="mt-1 text-4xl font-bold">¿A dónde vamos?</h1>
        <p className="mt-2 text-muted">Organiza la próxima aventura entre todos.</p>
      </header>

      <section className="relative mt-7 overflow-hidden rounded-[2rem] bg-[#0f5f59] bg-cover bg-center p-6 text-white shadow-xl shadow-[#0f5f59]/10" style={{ backgroundImage: `linear-gradient(rgba(8,47,46,.72), rgba(8,47,46,.55)), url(${fondoCabecera})` }}>
        <div className="absolute -right-16 -top-20 size-52 rounded-full border-[32px] border-white/5" />
        <div className="relative">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-white/10">
            <MapPin className="text-sun" aria-hidden />
          </span>
          {session ? <NextTrip /> : <Empty />}
        </div>
      </section>

      {session && (
        <section className="mt-7">
          <h2 className="text-xl font-bold">Accesos rápidos</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { to: '/viajes', label: 'Crear viaje', icon: Plus },
              { to: '/explorar', label: 'Explorar', icon: Compass },
              { to: '/gastos', label: 'Gastos', icon: Wallet },
              { to: '/viajes', label: 'Participantes', icon: Users },
            ].map(({ to, label, icon: Icon }) => (
              <Link key={label} to={to} className="flex min-h-24 flex-col justify-between rounded-2xl border border-line bg-card p-4 transition-transform hover:-translate-y-0.5">
                <Icon className="text-sea" size={22} aria-hidden />
                <span className="mt-4 font-semibold">{label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

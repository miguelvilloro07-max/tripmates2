import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import TripForm from '../components/TripForm'
import { useTrips } from '../hooks/useData'
import { button, input, secondary } from '../components/ui'

function List() {
  const { trips, error, reload } = useTrips()
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()
  function join(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    navigate(`/unirse/${String(new FormData(e.currentTarget).get('code')).trim()}`)
  }
  return (
    <>
      <h1 className="text-3xl font-bold">Mis viajes</h1>
      {creating
        ? <TripForm onDone={() => { setCreating(false); reload() }} onCancel={() => setCreating(false)} />
        : <button onClick={() => setCreating(true)} className={`${button} mt-6`}>Crear viaje</button>}
      <form onSubmit={join} className="mt-4 flex gap-2">
        <input name="code" required aria-label="Código de invitación" placeholder="Código de invitación" className={input} />
        <button className={secondary}>Unirme</button>
      </form>
      {error && <p role="alert" className="mt-4">{error}</p>}
      {trips?.length === 0 && <p className="mt-6 text-muted">Todavía no tienes viajes. Crea uno o únete con un código.</p>}
      <ul className="mt-6 space-y-3">
        {trips?.map(t => (
          <li key={t.id}>
            <Link to={`/viajes/${t.id}`} className="block rounded-2xl border-l-8 border-sea bg-card p-5">
              <h2 className="text-xl font-bold">{t.name}</h2>
              <p className="text-muted">{t.destination}, del {new Date(t.start_date).toLocaleDateString('es')} al {new Date(t.end_date).toLocaleDateString('es')}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function MisViajes() {
  return <RequireAuth>{() => <List />}</RequireAuth>
}

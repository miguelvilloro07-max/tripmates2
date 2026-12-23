import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import RequireAuth from './RequireAuth'
import { useTrips } from '../hooks/useData'
import type { Trip } from '../lib/supabase'

function Load({ title, children }: { title: string; children: (t: Trip, userId: string) => ReactNode; }) {
  return <RequireAuth>{s => <Inner title={title} userId={s.user.id}>{children}</Inner>}</RequireAuth>
}
function Inner({ title, userId, children }: { title: string; userId: string; children: (t: Trip, userId: string) => ReactNode }) {
  const { id } = useParams()
  const { trips, error } = useTrips()
  const trip = trips?.find(t => t.id === id)
  if (!trip) return <p>{error || (trips ? 'No participas en este viaje.' : 'Cargando…')}</p>
  return (
    <>
      <Link to={`/viajes/${trip.id}`} className="text-sea underline">Volver a {trip.name}</Link>
      <h1 className="mt-2 text-3xl font-bold">{title}</h1>
      {children(trip, userId)}
    </>
  )
}
export default Load

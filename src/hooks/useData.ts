import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, type Trip } from '../lib/supabase'

export function useSession() {
  const [session, setSession] = useState<Session | null>()
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session // undefined = cargando
}

// Viajes del usuario, actualizados en tiempo real
export function useTrips() {
  const [trips, setTrips] = useState<Trip[]>()
  const [error, setError] = useState('')
  const reload = useCallback(async () => {
    const { data, error } = await supabase.from('trips').select('*').order('start_date')
    setError(error ? 'No se pudieron cargar los viajes. Revisa tu conexión.' : '')
    if (data) setTrips(data)
  }, [])
  useEffect(() => {
    reload()
    const channel = supabase.channel(`trips-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trips' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_members' }, reload)
      .subscribe()
    window.addEventListener('focus', reload)
    return () => { supabase.removeChannel(channel); window.removeEventListener('focus', reload) }
  }, [reload])
  return { trips, error, reload }
}

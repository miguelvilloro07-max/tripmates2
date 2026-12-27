import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

// Consulta que se recarga en tiempo real
export function useRows<T>(table: string, select: string, tripId: string, extra?: string) {
  const cacheKey = `rows-${table}-${tripId}`
  const [rows, setRows] = useState<T[]>(() => { try { return JSON.parse(localStorage.getItem(cacheKey) ?? 'undefined') } catch { return undefined } })
  const [error, setError] = useState('')
  const reload = useCallback(async () => {
    const { data, error } = await supabase.from(table).select(select).eq('trip_id', tripId)
    setError(error ? 'No se pudo cargar. ¿Has ejecutado las migraciones SQL?' : '')
    if (data) { setRows(data as T[]); try { localStorage.setItem(cacheKey, JSON.stringify(data)) } catch { /* sin conexión se usa la copia anterior */ } }
  }, [table, select, tripId, cacheKey])
  useEffect(() => {
    reload()
    let channel = supabase.channel(`${table}-${crypto.randomUUID()}`)
    for (const t of [table, extra]) if (t) channel = channel.on('postgres_changes', { event: '*', schema: 'public', table: t }, reload)
    channel.subscribe()
    window.addEventListener('focus', reload)
    return () => { supabase.removeChannel(channel); window.removeEventListener('focus', reload) }
  }, [reload, table, extra])
  return { rows, error, reload }
}

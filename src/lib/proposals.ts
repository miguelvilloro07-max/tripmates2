import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

export type Kind = 'flight' | 'stay' | 'activity'
export type Proposal = {
  id: string; kind: Kind; title: string; link: string | null; price: number | null
  source: 'manual' | 'osm'; data: Record<string, string>
}
export const today = () => new Date().toLocaleDateString('sv')
export const euro = (n: number) => n.toLocaleString('es', { style: 'currency', currency: 'EUR' })

export function useProposals(tripId: string, kind: Kind) {
  const [items, setItems] = useState<Proposal[]>()
  const [error, setError] = useState('')
  const reload = useCallback(async () => {
    const { data, error } = await supabase.from('proposals').select('*').match({ trip_id: tripId, kind }).order('created_at')
    setError(error ? 'No se pudieron cargar las propuestas. ¿Has ejecutado fase3.sql?' : '')
    if (data) setItems(data)
  }, [tripId, kind])
  useEffect(() => {
    reload()
    const channel = supabase.channel(`proposals-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'proposals' }, reload)
      .subscribe()
    window.addEventListener('focus', reload)
    return () => { supabase.removeChannel(channel); window.removeEventListener('focus', reload) }
  }, [reload])
  return { items, error, reload }
}

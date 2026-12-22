import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const configured = Boolean(url && key)
// Sin configurar, la app sigue funcionando y muestra un aviso
export const supabase = createClient(url || 'http://localhost', key || 'sin-clave', { auth: { flowType: 'pkce' } })

export type Trip = {
  id: string; owner_id: string; name: string; destination: string
  start_date: string; end_date: string; budget: number | null
  description: string | null; image_path: string | null; invite_code: string
}

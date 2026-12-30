import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const configured = Boolean(url && key)
// Sin configurar, la app sigue funcionando y muestra un aviso
export const supabase = createClient(url || 'http://localhost', key || 'sin-clave', { auth: { flowType: 'pkce' } })

export type Trip = {
  id: string; owner_id: string; name: string; destination: string
  start_date: string; end_date: string; budget: number | null
  description: string | null; image_path: string | null; invite_code: string; invite_expires?: string; share_token?: string | null
}

// Al cerrar sesión se borra todo lo del usuario guardado en el navegador (solo queda el tema)
supabase.auth.onAuthStateChange(event => {
  if (event !== 'SIGNED_OUT') return
  for (const key of Object.keys(localStorage)) if (!/^(theme|font-big|welcome-done)$/.test(key)) localStorage.removeItem(key)
  sessionStorage.clear()
})

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  // Sin conexión, al menos se borra la sesión de este dispositivo
  if (error) await supabase.auth.signOut({ scope: 'local' })
}

// Descarga un archivo privado sin dejarlo en la caché HTTP del navegador
export async function privateUrl(bucket: string, path: string) {
  try {
    const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60)
    const res = data && await fetch(data.signedUrl, { cache: 'no-store' })
    return res?.ok ? URL.createObjectURL(await res.blob()) : ''
  } catch { return '' }
}

import { useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useSession } from '../hooks/useData'
import { configured, supabase } from '../lib/supabase'
import { button, card, input } from './ui'

function AuthForm() {
  const [signup, setSignup] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    setBusy(true); setError('')
    const { data, error } = signup
      ? await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { name: f.name } } })
      : await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
    setBusy(false)
    if (error) setError(`No se pudo continuar: ${error.message}`)
    else if (!data.session) setError('Revisa tu correo para confirmar la cuenta.')
  }
  return (
    <form onSubmit={submit} className={card}>
      <h1 className="text-2xl font-bold">{signup ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
      {signup && <label className="block">Tu nombre<input name="name" required maxLength={40} className={input} /></label>}
      <label className="block">Correo<input name="email" type="email" required autoComplete="email" className={input} /></label>
      <label className="block">Contraseña<input name="password" type="password" required minLength={8} autoComplete={signup ? 'new-password' : 'current-password'} className={input} /></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className={button}>{signup ? 'Crear cuenta' : 'Entrar'}</button>
      <button type="button" onClick={() => setSignup(!signup)} className="block text-sea underline">
        {signup ? 'Ya tengo cuenta' : 'Quiero registrarme'}
      </button>
    </form>
  )
}

export default function RequireAuth({ children }: { children: (s: Session) => ReactNode }) {
  const session = useSession()
  if (!configured) return <p className={card}>Falta configurar Supabase. Sigue la guía GUIA-FASE2.md.</p>
  if (session === undefined) return <p className="text-muted">Cargando…</p>
  return session ? <>{children(session)}</> : <AuthForm />
}

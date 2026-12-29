import { Moon, Sun } from 'lucide-react'
import RequireAuth from '../components/RequireAuth'
import { secondary } from '../components/ui'
import { signOut } from '../lib/supabase'
import { Install } from '../components/Pwa'
import Notifications from '../components/Notifications'
import { useTheme } from '../hooks/useTheme'

export default function Perfil() {
  const { dark, toggle } = useTheme()
  const big = localStorage.getItem('font-big') === '1'
  return (
    <>
      <h1 className="text-3xl font-bold">Perfil</h1>
      <button onClick={toggle} className="mt-6 flex w-full items-center gap-3 rounded-2xl bg-card p-5 text-left">
        {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
        {dark ? 'Activar modo claro' : 'Activar modo oscuro'}
        <button className={secondary} onClick={() => { localStorage.setItem('font-big', big ? '0' : '1'); document.documentElement.style.fontSize = big ? '' : '112.5%'; location.reload() }}>{big ? 'Letra normal' : 'Letra grande'}</button>
      </button>
      <Install />
      <Notifications />
      <div className="mt-6">
        <RequireAuth>{s => (
          <section className="space-y-3 rounded-2xl bg-card p-5">
            <p className="font-semibold">{s.user.user_metadata.name}</p>
            <p className="break-all text-muted">{s.user.email}</p>
            <button onClick={signOut} className={secondary}>Cerrar sesión</button>
          </section>
        )}</RequireAuth>
      </div>
    </>
  )
}

import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

export default function Perfil() {
  const { dark, toggle } = useTheme()
  return (
    <>
      <h1 className="text-3xl font-bold">Perfil</h1>
      <button onClick={toggle} className="mt-6 flex w-full items-center gap-3 rounded-2xl bg-card p-5 text-left">
        {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
        {dark ? 'Activar modo claro' : 'Activar modo oscuro'}
      </button>
      <p className="mt-4 text-muted">El registro y el inicio de sesión se añadirán al conectar Supabase.</p>
    </>
  )
}

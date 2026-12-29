import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
const Organizar = lazy(() => import('./pages/Organizar'))
const Resumen = lazy(() => import('./pages/Resumen'))
import { useTheme } from './hooks/useTheme'
import Layout from './components/Layout'
import Inicio from './pages/Inicio'
import MisViajes from './pages/MisViajes'
const Explorar = lazy(() => import('./pages/Explorar'))
const Gastos = lazy(() => import('./pages/Gastos'))
import Perfil from './pages/Perfil'
import Viaje from './pages/Viaje'
import Unirse from './pages/Unirse'
import Compartido from './pages/Compartido'
const Votaciones = lazy(() => import('./pages/Votaciones'))
const Itinerario = lazy(() => import('./pages/Itinerario'))
const Tareas = lazy(() => import('./pages/Tareas'))

const Mapa = lazy(() => import('./pages/Mapa'))

export default function App() {
  useTheme()
  const pageFallback = <p className="rounded-2xl border border-line bg-card p-5 text-muted">Cargando…</p>
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="viajes" element={<MisViajes />} />
        <Route path="viajes/:id" element={<Viaje />} />
        <Route path="viajes/:id/votaciones" element={<Suspense fallback={pageFallback}><Votaciones /></Suspense>} />
        <Route path="viajes/:id/itinerario" element={<Suspense fallback={pageFallback}><Itinerario /></Suspense>} />
        <Route path="viajes/:id/tareas" element={<Suspense fallback={pageFallback}><Tareas /></Suspense>} />
        <Route path="viajes/:id/mapa" element={<Suspense fallback={pageFallback}><Mapa /></Suspense>} />
        <Route path="viajes/:id/organizar" element={<Suspense fallback={pageFallback}><Organizar /></Suspense>} />
        <Route path="viajes/:id/resumen" element={<Suspense fallback={pageFallback}><Resumen /></Suspense>} />
        <Route path="unirse/:code" element={<Unirse />} />
        <Route path="compartido/:token" element={<Compartido />} />
        <Route path="explorar" element={<Suspense fallback={pageFallback}><Explorar /></Suspense>} />
        <Route path="gastos" element={<Suspense fallback={pageFallback}><Gastos /></Suspense>} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

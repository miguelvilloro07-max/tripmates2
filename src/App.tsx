import { Navigate, Route, Routes } from 'react-router-dom'
import { useTheme } from './hooks/useTheme'
import Layout from './components/Layout'
import Inicio from './pages/Inicio'
import MisViajes from './pages/MisViajes'
import Explorar from './pages/Explorar'
import Gastos from './pages/Gastos'
import Perfil from './pages/Perfil'
import Viaje from './pages/Viaje'
import Unirse from './pages/Unirse'
import Votaciones from './pages/Votaciones'
import Itinerario from './pages/Itinerario'

export default function App() {
  useTheme()
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="viajes" element={<MisViajes />} />
        <Route path="viajes/:id" element={<Viaje />} />
        <Route path="viajes/:id/votaciones" element={<Votaciones />} />
        <Route path="viajes/:id/itinerario" element={<Itinerario />} />
        <Route path="unirse/:code" element={<Unirse />} />
        <Route path="explorar" element={<Explorar />} />
        <Route path="gastos" element={<Gastos />} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

import { Navigate, Route, Routes } from 'react-router-dom'
import { useTheme } from './hooks/useTheme'
import Layout from './components/Layout'
import Inicio from './pages/Inicio'
import MisViajes from './pages/MisViajes'
import Explorar from './pages/Explorar'
import Gastos from './pages/Gastos'
import Perfil from './pages/Perfil'

export default function App() {
  useTheme()
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="viajes" element={<MisViajes />} />
        <Route path="explorar" element={<Explorar />} />
        <Route path="gastos" element={<Gastos />} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

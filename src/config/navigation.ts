import { Compass, House, Map, User, Wallet } from 'lucide-react'

export const navigation = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/viajes', label: 'Mis viajes', icon: Map },
  { to: '/explorar', label: 'Explorar', icon: Compass },
  { to: '/gastos', label: 'Gastos', icon: Wallet },
  { to: '/perfil', label: 'Perfil', icon: User },
]

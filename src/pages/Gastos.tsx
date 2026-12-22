import { Wallet } from 'lucide-react'
import EmptyState from '../components/EmptyState'

export default function Gastos() {
  return <EmptyState title="Gastos" icon={Wallet} heading="Sin gastos registrados" text="El reparto de gastos entre amigos llega en la fase 5." />
}

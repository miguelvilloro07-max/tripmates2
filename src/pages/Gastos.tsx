import { Link, useSearchParams } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'
import ExpenseForm from '../components/ExpenseForm'
import Budget from '../components/Budget'
import { useTrips } from '../hooks/useData'
import { useRows } from '../lib/useRows'
import { balances, eur, settle } from '../lib/money'
import { supabase, type Trip } from '../lib/supabase'
import { card, input, secondary } from '../components/ui'

type Expense = {
  id: string; created_by: string; created_at: string; concept: string; amount_cents: number; currency: string
  rate: number; rate_date: string; rate_source: string; eur_cents: number; paid_by: string; day: string
  category: string; notes: string | null; receipt_path: string | null; shares: Record<string, number>
}
type Payment = { id: string; created_by: string; created_at: string; from_user: string; to_user: string; cents: number }
type Member = { user_id: string; profiles: { name: string } | null }
const date = (d: string) => new Date(d).toLocaleDateString('es')

function Ledger({ trip, userId }: { trip: Trip; userId: string }) {
  const expenses = useRows<Expense>('expenses', '*', trip.id)
  const payments = useRows<Payment>('payments', '*', trip.id)
  const members = useRows<Member>('trip_members', 'user_id, profiles(name)', trip.id)
  const error = expenses.error || payments.error || members.error
  if (error) return <p role="alert" className="mt-6">{error}</p>
  if (!expenses.rows || !payments.rows || !members.rows) return <p className="mt-6">Cargando…</p>

  const people: [string, string][] = members.rows.map(m => [m.user_id, m.profiles?.name ?? 'Viajero'])
  const name = (id: string) => people.find(p => p[0] === id)?.[1] ?? 'Ex participante'
  const owner = trip.owner_id === userId
  const balance = balances(expenses.rows, payments.rows)
  const total = expenses.rows.reduce((a, e) => a + e.eur_cents, 0)
  const spent: Record<string, number> = {}
  for (const e of expenses.rows) spent[e.category] = (spent[e.category] ?? 0) + e.eur_cents
  const ids = [...new Set([...people.map(p => p[0]), ...Object.keys(balance)])]
  const reload = () => { expenses.reload(); payments.reload() }

  async function pay(from_user: string, to_user: string, cents: number) {
    if (!confirm(`¿Marcar como pagados ${eur(cents)} de ${name(from_user)} a ${name(to_user)}?`)) return
    const { error } = await supabase.from('payments').insert({ trip_id: trip.id, from_user, to_user, cents })
    if (error) alert('No se pudo marcar. Puede que las cuentas hayan cambiado.')
    reload()
  }
  async function remove(table: 'expenses' | 'payments', id: string, receipt?: string | null) {
    if (!confirm('¿Borrar este movimiento?')) return
    const { data, error } = await supabase.from(table).delete().eq('id', id).select()
    if (error || !data?.length) alert('No se pudo borrar.')
    else if (receipt) await supabase.storage.from('receipts').remove([receipt])
    reload()
  }
  async function open(path: string) {
    const tab = window.open('', '_blank')
    const { data } = await supabase.storage.from('receipts').createSignedUrl(path, 300)
    if (data && tab) tab.location.href = data.signedUrl
    else { tab?.close(); alert('No se pudo abrir el justificante.') }
  }

  const history = [...expenses.rows.map(e => ({ ...e, kind: 'expense' as const })), ...payments.rows.map(p => ({ ...p, kind: 'payment' as const }))]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  return (
    <>
      <section className={card}>
        <h2 className="text-xl font-bold">Total gastado: {eur(total)}</h2>
        {ids.map(id => {
          const share = expenses.rows!.reduce((a, e) => a + (e.shares[id] ?? 0), 0)
          const b = balance[id] ?? 0
          return <p key={id}><strong>{name(id)}</strong>: le corresponden {eur(share)}. {b > 0 ? `Le deben ${eur(b)}` : b < 0 ? `Debe ${eur(-b)}` : 'En paz'}.</p>
        })}
        <h3 className="font-bold">Para saldar las deudas</h3>
        {settle(balance).map(t => (
          <p key={t.from + t.to} className="flex items-center justify-between gap-3">
            <span>{name(t.from)} paga {eur(t.cents)} a {name(t.to)}</span>
            {(owner || t.from === userId || t.to === userId) && <button onClick={() => pay(t.from, t.to, t.cents)} className={secondary}>Marcar pagado</button>}
          </p>
        ))}
        {!settle(balance).length && <p className="text-muted">No hay deudas pendientes.</p>}
      </section>
      <ExpenseForm trip={trip} userId={userId} people={people} onSaved={reload} />
      <Budget trip={trip} people={people.length} spent={spent} />
      <section className={card}>
        <h2 className="text-xl font-bold">Historial</h2>
        {!history.length && <p className="text-muted">Todavía no hay movimientos.</p>}
        {history.map(h => (
          <div key={h.id} className="break-words border-t border-line pt-3">
            {h.kind === 'payment'
              ? <p>{date(h.created_at)}: {name(h.from_user)} pagó {eur(h.cents)} a {name(h.to_user)}</p>
              : <>
                  <p className="font-bold">{h.concept}: {eur(h.eur_cents)}</p>
                  <p className="text-sm text-muted">{date(h.day)}, {h.category}, pagó {name(h.paid_by)}</p>
                  {h.currency !== 'EUR' && <p className="text-sm text-muted">{(h.amount_cents / 100).toLocaleString('es')} {h.currency}, tipo {Number(h.rate)} del {date(h.rate_date)} ({h.rate_source === 'manual' ? 'a mano' : 'BCE'})</p>}
                  <p className="text-sm">{Object.entries(h.shares).map(([id, c]) => `${name(id)} ${eur(c)}`).join(', ')}</p>
                  {h.notes && <p className="whitespace-pre-wrap">{h.notes}</p>}
                  {h.receipt_path && <button onClick={() => open(h.receipt_path!)} className="mr-4 text-sea underline">Ver justificante</button>}
                </>}
            {(h.created_by === userId || (owner && h.kind === 'expense')) &&
              <button onClick={() => remove(h.kind === 'payment' ? 'payments' : 'expenses', h.id, h.kind === 'expense' ? h.receipt_path : null)} className="text-muted underline">Borrar</button>}
          </div>
        ))}
      </section>
    </>
  )
}

function Picker({ userId }: { userId: string }) {
  const { trips, error } = useTrips()
  const [params, setParams] = useSearchParams()
  const trip = trips?.find(t => t.id === params.get('viaje')) ?? trips?.[0]
  if (!trips) return <p className="mt-6">{error || 'Cargando…'}</p>
  if (!trip) return <p className="mt-6">Primero necesitas un viaje. <Link to="/viajes" className="text-sea underline">Crear o unirme</Link></p>
  return (
    <>
      <label className="mt-6 block">Viaje
        <select value={trip.id} onChange={e => setParams({ viaje: e.target.value }, { replace: true })} className={input}>
          {trips.map(t => <option key={t.id} value={t.id}>{t.name} ({t.destination})</option>)}
        </select>
      </label>
      <Ledger key={trip.id} trip={trip} userId={userId} />
    </>
  )
}

export default function Gastos() {
  return (
    <>
      <h1 className="text-3xl font-bold">Gastos</h1>
      <RequireAuth>{s => <Picker userId={s.user.id} />}</RequireAuth>
    </>
  )
}

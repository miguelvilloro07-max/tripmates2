import { useMemo, useState, type FormEvent } from 'react'
import { Check, Circle, Clock3, Pencil, Plus, Trash2 } from 'lucide-react'
import TripPage from '../components/TripPage'
import { useRows } from '../lib/useRows'
import { supabase, type Trip } from '../lib/supabase'
import { button, card, input, secondary } from '../components/ui'

type Task = {
  id: string
  title: string
  body: string | null
  assignee: string | null
  due: string | null
  done: boolean
  priority: 'alta' | 'media' | 'baja'
}
type Member = { user_id: string; profiles: { name: string } | null }
type Filter = 'all' | 'open' | 'done'

const priorityLabel = { alta: 'Alta', media: 'Media', baja: 'Baja' }
const priorityStyle = {
  alta: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
  media: 'bg-sun/25 text-ink',
  baja: 'bg-bg text-muted',
}
const today = () => new Date().toISOString().slice(0, 10)

function TaskItem({
  task, members, memberName, onSave, onToggle, onDelete,
}: {
  task: Task
  members: Member[]
  memberName: (id: string | null) => string
  onSave: (values: Pick<Task, 'title' | 'body' | 'assignee' | 'due' | 'priority'>) => Promise<boolean>
  onToggle: () => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const overdue = !task.done && Boolean(task.due && task.due < today())

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    const saved = await onSave({
      title: String(form.get('title')).trim(),
      body: String(form.get('body') ?? '').trim() || null,
      assignee: String(form.get('assignee') ?? '') || null,
      due: String(form.get('due') ?? '') || null,
      priority: String(form.get('priority')) as Task['priority'],
    })
    setBusy(false)
    if (saved) setEditing(false)
  }

  return (
    <article className={`rounded-2xl border p-4 ${overdue ? 'border-red-300 bg-red-50/60 dark:bg-red-950/20' : 'border-line bg-card'}`}>
      {editing ? (
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm font-semibold">Tarea
            <input name="title" required maxLength={200} defaultValue={task.title} className={input} />
          </label>
          <label className="block text-sm font-semibold">Detalles
            <textarea name="body" maxLength={4000} defaultValue={task.body ?? ''} className={input} />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm font-semibold">Responsable
              <select name="assignee" defaultValue={task.assignee ?? ''} className={input}>
                <option value="">Sin responsable</option>
                {members.map(m => <option key={m.user_id} value={m.user_id}>{memberName(m.user_id)}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">Fecha límite
              <input name="due" type="date" defaultValue={task.due ?? ''} className={input} />
            </label>
            <label className="block text-sm font-semibold">Prioridad
              <select name="priority" defaultValue={task.priority} className={input}>
                {Object.entries(priorityLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          <div className="flex gap-2">
            <button disabled={busy} className={button}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
            <button type="button" onClick={() => setEditing(false)} className={secondary}>Cancelar</button>
          </div>
        </form>
      ) : (
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onToggle}
            aria-label={task.done ? 'Marcar como pendiente' : 'Marcar como completada'}
            aria-pressed={task.done}
            className={`mt-0.5 shrink-0 rounded-full ${task.done ? 'text-sea' : 'text-muted hover:text-sea'}`}
          >
            {task.done ? <Check size={23} aria-hidden /> : <Circle size={23} aria-hidden />}
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`font-semibold ${task.done ? 'text-muted line-through' : ''}`}>{task.title}</h3>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${priorityStyle[task.priority]}`}>Prioridad {priorityLabel[task.priority]}</span>
            </div>
            {task.body && <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{task.body}</p>}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span>{memberName(task.assignee)}</span>
              {task.due && (
                <span className={`flex items-center gap-1 ${overdue ? 'font-semibold text-red-700 dark:text-red-300' : ''}`}>
                  <Clock3 size={15} aria-hidden />
                  {overdue ? 'Vencida: ' : 'Límite: '}
                  {new Date(`${task.due}T12:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => setEditing(true)} aria-label={`Editar ${task.title}`} className="rounded-full p-2 text-muted hover:bg-bg hover:text-ink">
              <Pencil size={17} aria-hidden />
            </button>
            <button type="button" onClick={onDelete} aria-label={`Borrar ${task.title}`} className="rounded-full p-2 text-muted hover:bg-red-100 hover:text-red-700">
              <Trash2 size={17} aria-hidden />
            </button>
          </div>
        </div>
      )}
    </article>
  )
}

function TaskBoard({ trip }: { trip: Trip }) {
  const entries = useRows<Task & { kind: string }>('entries', '*', trip.id)
  const membersQuery = useRows<Member>('trip_members', 'user_id, profiles(name)', trip.id)
  const [filter, setFilter] = useState<Filter>('open')
  const [error, setError] = useState('')
  const tasks = useMemo(() => (entries.rows ?? []).filter(task => task.kind === 'task'), [entries.rows])
  const openCount = tasks.filter(task => !task.done).length
  const doneCount = tasks.length - openCount
  const filtered = tasks
    .filter(task => filter === 'all' || (filter === 'open' ? !task.done : task.done))
    .sort((a, b) => Number(a.done) - Number(b.done)
      || (a.due ?? '9999-12-31').localeCompare(b.due ?? '9999-12-31')
      || ['alta', 'media', 'baja'].indexOf(a.priority) - ['alta', 'media', 'baja'].indexOf(b.priority))
  const members = membersQuery.rows ?? []
  const memberName = (id: string | null) => members.find(m => m.user_id === id)?.profiles?.name ?? 'Sin responsable'

  async function save(query: PromiseLike<{ error: unknown }>) {
    const result = await query
    if (result.error) {
      setError('No se pudo guardar la tarea. Revisa la conexión e inténtalo de nuevo.')
      return false
    }
    setError('')
    await entries.reload()
    return true
  }

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fields = new FormData(form)
    const ok = await save(supabase.from('entries').insert({
      trip_id: trip.id,
      kind: 'task',
      title: String(fields.get('title')).trim(),
      body: String(fields.get('body') ?? '').trim() || null,
      assignee: String(fields.get('assignee') ?? '') || null,
      due: String(fields.get('due') ?? '') || null,
      priority: String(fields.get('priority')),
    }))
    if (ok) form.reset()
  }

  async function update(task: Task, values: Partial<Task>) {
    return save(supabase.from('entries').update(values).eq('id', task.id))
  }

  async function remove(task: Task) {
    if (!confirm(`¿Borrar la tarea «${task.title}» para todo el grupo?`)) return
    await save(supabase.from('entries').delete().eq('id', task.id))
  }

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'open', label: 'Pendientes', count: openCount },
    { id: 'done', label: 'Completadas', count: doneCount },
    { id: 'all', label: 'Todas', count: tasks.length },
  ]

  return (
    <>
      <section className="mt-6 rounded-3xl bg-[#0f5f59] p-5 text-white sm:p-6">
        <p className="text-sm font-semibold text-white/75">Progreso del grupo</p>
        <div className="mt-2 flex items-end justify-between gap-4">
          <p className="text-3xl font-bold">{doneCount}<span className="text-lg font-medium text-white/70"> / {tasks.length} completadas</span></p>
          {tasks.length > 0 && <p className="text-lg font-bold text-sun">{Math.round(doneCount / tasks.length * 100)}%</p>}
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-label="Progreso de tareas" aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={doneCount}>
          <div className="h-full rounded-full bg-sun transition-all" style={{ width: tasks.length ? `${doneCount / tasks.length * 100}%` : '0%' }} />
        </div>
      </section>

      <form onSubmit={add} className={card}>
        <h2 className="flex items-center gap-2 text-xl font-bold"><Plus size={20} aria-hidden />Añadir tarea</h2>
        <label className="block text-sm font-semibold">¿Qué hay que hacer?
          <input name="title" required maxLength={200} placeholder="Ej. Reservar alojamiento" className={input} />
        </label>
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-sea">Añadir detalles y organización</summary>
          <div className="mt-3 space-y-3">
            <label className="block text-sm font-semibold">Detalles
              <textarea name="body" maxLength={4000} placeholder="Información útil para el grupo" className={input} />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-sm font-semibold">Responsable
                <select name="assignee" defaultValue="" className={input}>
                  <option value="">Sin responsable</option>
                  {members.map(m => <option key={m.user_id} value={m.user_id}>{memberName(m.user_id)}</option>)}
                </select>
              </label>
              <label className="block text-sm font-semibold">Fecha límite
                <input name="due" type="date" min={today()} className={input} />
              </label>
              <label className="block text-sm font-semibold">Prioridad
                <select name="priority" defaultValue="media" className={input}>
                  {Object.entries(priorityLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </div>
          </div>
        </details>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {membersQuery.error && <p role="alert" className="text-sm text-red-700">{membersQuery.error}</p>}
        <button className={button}>Crear tarea</button>
      </form>

      <section className="mt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Lista de tareas</h2>
          <div className="flex gap-1 rounded-full bg-bg p-1" aria-label="Filtrar tareas">
            {filters.map(item => (
              <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}
                className={`rounded-full px-3 py-2 text-sm font-semibold ${filter === item.id ? 'bg-card text-sea shadow-sm' : 'text-muted'}`}>
                {item.label} <span className="opacity-70">{item.count}</span>
              </button>
            ))}
          </div>
        </div>
        {entries.error && <p role="alert" className="mt-4 text-red-700">{entries.error}</p>}
        {!entries.rows
          ? <p className="mt-4 text-muted">Cargando tareas…</p>
          : filtered.length === 0
            ? <div className="mt-4 rounded-3xl border border-dashed border-line p-8 text-center">
                <Check className="mx-auto text-sea" size={36} aria-hidden />
                <h3 className="mt-3 font-bold">{filter === 'open' ? '¡Todo listo!' : filter === 'done' ? 'Aún no hay tareas completadas' : 'Aún no hay tareas'}</h3>
                <p className="mt-1 text-sm text-muted">{filter === 'open' ? 'No quedan tareas pendientes para este viaje.' : 'Añade la primera tarea para organizaros entre todos.'}</p>
              </div>
            : <div className="mt-4 space-y-3">
                {filtered.map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    members={members}
                    memberName={memberName}
                    onSave={values => update(task, values)}
                    onToggle={() => update(task, { done: !task.done })}
                    onDelete={() => remove(task)}
                  />
                ))}
              </div>}
      </section>
    </>
  )
}

export default function Tareas() {
  return <TripPage title="Tareas">{trip => <TaskBoard key={trip.id} trip={trip} />}</TripPage>
}

export function tally(options: { id: string }[], votes: { option_id: string }[]) {
  const counts = options.map(o => votes.filter(v => v.option_id === o.id).length)
  const top = Math.max(0, ...counts)
  return { counts, winners: top ? options.filter((_, i) => counts[i] === top).map(o => o.id) : [] }
}

export type Candidate = {
  title: string; category: string; proposal_id: string | null; id?: string
  lat: number | null; lon: number | null; price: number | null; hours: string; votes: number
}
export type Slot = Candidate & { day: string; start_time: string }

const times: Record<string, string[]> = {
  Restaurantes: ['14:00', '21:00'], 'Bares y pubs': ['20:00', '22:30'], Discotecas: ['23:30'],
  Miradores: ['18:30', '12:00'], Playas: ['11:00', '16:00'],
}
const other = ['10:00', '12:00', '16:00', '18:00']

// false solo si el horario de OSM es sencillo y seguro que está cerrado; si no se entiende, null
export function isOpen(hours: string, day: string, time: string): boolean | null {
  if (hours === '24/7') return true
  const names = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  const wd = new Date(`${day}T12:00:00Z`).getUTCDay()
  let open: boolean | null = null
  for (const rule of hours.split(';').map(r => r.trim()).filter(Boolean)) {
    const m = rule.match(/^(?:(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))? )?(off|(\d\d:\d\d)-(\d\d:\d\d))$/)
    if (!m || (m[5] && m[5] <= m[4])) return null
    const from = m[1] ? names.indexOf(m[1]) : wd
    const to = m[2] ? names.indexOf(m[2]) : from
    if ((wd - from + 7) % 7 <= (to - from + 7) % 7) open = m[3] !== 'off' && time >= m[4] && time < m[5]
    else open ??= false
  }
  return open
}

function km(a: Candidate, b: Candidate) {
  if (a.lat === null || b.lat === null || a.lon === null || b.lon === null) return 1e6
  return 111 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180))
}

// Empieza cada día por lo más votado y sigue con lo más cercano
export function suggest(days: string[], places: Candidate[], perDay: number, budget: number | null,
  taken: { day: string | null; start_time: string | null }[] = [], spent = 0) {
  const left = [...places].sort((a, b) => b.votes - a.votes)
  const plan: Slot[] = []
  for (const day of days) {
    const used = taken.filter(t => t.day === day)
    const busy = new Set(used.map(t => t.start_time?.slice(0, 5)))
    let count = used.length
    let last: Candidate | undefined
    while (count < perDay) {
      const next = (last ? [...left].sort((a, b) => km(last!, a) - km(last!, b)) : left)
        .map(p => ({ p, time: (times[p.category] ?? other).find(t => !busy.has(t) && isOpen(p.hours, day, t) !== false) }))
        .find(x => x.time && (budget === null || spent + (x.p.price ?? 0) <= budget))
      if (!next) break
      plan.push({ ...next.p, day, start_time: next.time! })
      left.splice(left.indexOf(next.p), 1)
      busy.add(next.time); spent += next.p.price ?? 0; count++; last = next.p
    }
  }
  return { plan: plan.sort((a, b) => (a.day + a.start_time).localeCompare(b.day + b.start_time)), left }
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tally, suggest, isOpen, type Candidate } from '../src/lib/logic.ts'

const o = [{ id: 'a' }, { id: 'b' }]
const p = (title: string, votes: number, lat: number, extra: Partial<Candidate> = {}): Candidate =>
  ({ title, votes, lat, lon: 0, category: 'Museos', proposal_id: null, price: null, hours: '', ...extra })

test('ganadora, empate y sin votos', () => {
  assert.deepEqual(tally(o, [{ option_id: 'b' }]).winners, ['b'])
  assert.deepEqual(tally(o, [{ option_id: 'a' }, { option_id: 'b' }]).winners, ['a', 'b'])
  assert.deepEqual(tally(o, []).winners, [])
})
test('horarios', () => {
  assert.equal(isOpen('Tu-Su 10:00-18:00; Mo off', '2027-01-04', '12:00'), false) // lunes
  assert.equal(isOpen('Tu-Su 10:00-18:00', '2027-01-05', '12:00'), true)
  assert.equal(isOpen('sunrise-sunset', '2027-01-05', '12:00'), null)
})
test('itinerario: votos, cercanía, cierre y presupuesto', () => {
  const r = suggest(['2027-01-04'], [p('lejos', 0, 9), p('cerca', 0, 1.01), p('votado', 3, 1),
    p('cerrado', 9, 1, { hours: 'Mo off' }), p('caro', 8, 1, { price: 100 })], 2, 50)
  assert.deepEqual(r.plan.map(s => s.title), ['votado', 'cerca'])
  assert.equal(r.left.length, 3)
})
test('respeta lo ya planificado', () => {
  const r = suggest(['2027-01-04'], [p('x', 0, 1)], 2, null, [{ day: '2027-01-04', start_time: '10:00:00' }])
  assert.equal(r.plan[0].start_time, '12:00')
})

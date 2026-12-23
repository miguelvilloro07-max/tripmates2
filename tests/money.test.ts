import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allocate, balances, convert, settle, toCents } from '../src/lib/money.ts'

test('10 € entre 3 no pierde céntimos', () => assert.deepEqual(allocate(1000, [1, 1, 1]), [334, 333, 333]))
test('porcentajes y cantidades', () => {
  assert.deepEqual(allocate(999, [5000, 3000, 2000]), [499, 300, 200])
  assert.deepEqual(allocate(100, [0, 1]), [0, 100])
})
test('importes y cambio sin errores de coma flotante', () => {
  assert.equal(toCents('0,29'), 29)
  assert.equal(toCents('1.005'), null)
  assert.equal(convert(1000, '0.91235000'), 912)
  assert.equal(convert(1, '0.50000000'), 1)
})
test('balances, liquidación y pagos', () => {
  const e = [{ paid_by: 'a', eur_cents: 1000, shares: { a: 334, b: 333, c: 333 } }]
  assert.deepEqual(balances(e, []), { a: 666, b: -333, c: -333 })
  assert.deepEqual(settle(balances(e, [])), [{ from: 'b', to: 'a', cents: 333 }, { from: 'c', to: 'a', cents: 333 }])
  const paid = [{ from_user: 'b', to_user: 'a', cents: 333 }, { from_user: 'c', to_user: 'a', cents: 333 }]
  assert.deepEqual(settle(balances(e, paid)), [])
})

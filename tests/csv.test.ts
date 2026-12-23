import { test } from 'node:test'
import assert from 'node:assert/strict'
import { csv } from '../src/lib/csv.ts'

test('escapa comillas y fórmulas', () => assert.equal(csv([['=1+1', 'a"b', null]]), `"'=1+1";"a""b";""`))

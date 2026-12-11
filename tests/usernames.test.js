import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeUsername, validateUsername, usernameSearch } from '../src/utils/username.js'

test('handles normalize capitals, allow dot/underscore, reject spaces and invalid starts', () => {
  assert.equal(normalizeUsername('Feyza.OZDEN_1'), 'feyza.ozden_1')
  for (const value of ['Feyza', 'a.b', 'a_b', 'a12', 'a'.repeat(30)]) assert.equal(validateUsername(value), null)
  for (const value of ['', 'ab', '1feyza', '_feyza', '.feyza', 'fey za', ' feyza', 'feyza ', 'a'.repeat(31), 'feyza!', 'feyza\n', 'şule']) assert.ok(validateUsername(value), value)
  assert.equal(usernameSearch(' @FEYZA_1 '), 'feyza_1')
})

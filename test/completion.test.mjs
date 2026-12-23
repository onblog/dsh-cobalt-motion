// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Martin

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const sandbox = {
  window: { __ModuleLoader__: { load() {} } },
  console,
  Date,
  Math,
  performance: { now: () => 0 },
}
vm.createContext(sandbox)
const { advanceCompletion, readLastTurn, isMainRunning } = vm.runInContext(source, sandbox)
const idle = () => ({ running: false, baseline: null, opened: null, celebratedTurn: null })

test('readLastTurn reads the newest turn and its end reason', () => {
  const chat = {
    timeline: {
      turnOrder: [1, 2],
      turns: new Map([[2, {
        turn: 2,
        status: 'closed',
        end: { data: { reason: { kind: 'completed' } } },
      }]]),
    },
  }
  assert.equal(readLastTurn(chat), '2|closed|completed')
  assert.equal(readLastTurn({ timeline: { turnOrder: [], turns: new Map() } }), '')
})

test('completed run celebrates once after its turn closes', () => {
  let state = idle()
  let result = advanceCompletion(state, true, '7|open|')
  assert.equal(result.celebrate, false)
  state = result.state

  result = advanceCompletion(state, false, '7|open|')
  assert.equal(result.celebrate, false)
  state = result.state

  result = advanceCompletion(state, false, '7|closed|completed')
  assert.equal(result.celebrate, true)
  state = result.state

  result = advanceCompletion(state, false, '7|closed|completed')
  assert.equal(result.celebrate, false)
})

test('aborted, errored and idle turns do not celebrate', () => {
  for (const reason of ['aborted', 'error', 'max-tokens']) {
    let result = advanceCompletion(idle(), true, '3|open|')
    result = advanceCompletion(result.state, false, `3|closed|${reason}`)
    assert.equal(result.celebrate, false, reason)
  }
  const result = advanceCompletion(idle(), false, '1|closed|completed')
  assert.equal(result.celebrate, false)
})

test('a previous completed turn is not credited to a new run', () => {
  let result = advanceCompletion(idle(), true, '4|closed|completed')
  assert.equal(result.celebrate, false)
  result = advanceCompletion(result.state, false, '4|closed|completed')
  assert.equal(result.celebrate, false)
})

test('a newer completed turn still celebrates after a fast run', () => {
  let result = advanceCompletion(idle(), true, '4|closed|completed')
  result = advanceCompletion(result.state, false, '5|closed|completed')
  assert.equal(result.celebrate, true)
  result = advanceCompletion(result.state, false, '5|closed|completed')
  assert.equal(result.celebrate, false)
})

test('engine state follows the main-view session only', () => {
  assert.equal(isMainRunning(undefined), false)
  assert.equal(isMainRunning({ byId: { a: { running: true, retainedBy: { mainView: 1 } } } }), true)
  assert.equal(isMainRunning({ byId: { a: { running: true, retainedBy: { sidebar: 1 } } } }), false)
  assert.equal(isMainRunning({ byId: { a: { running: false, retainedBy: { mainView: 1 } } } }), false)
})

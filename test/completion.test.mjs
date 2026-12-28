// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Martin

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const manifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const sandbox = {
  window: { __ModuleLoader__: { load() {} } },
  console,
  Date,
  Math,
  performance: { now: () => 0 },
}
vm.createContext(sandbox)
const {
  advanceCompletion,
  readLastTurn,
  isMainRunning,
  readRunningCalls,
  diffRunningCalls,
} = vm.runInContext(source, sandbox)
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

test('completion outcome distinguishes error and is emitted once', () => {
  let result = advanceCompletion(idle(), true, '9|open|')
  result = advanceCompletion(result.state, false, '9|closed|error')
  assert.equal(result.celebrate, false)
  assert.equal(result.outcome, 'error')
  result = advanceCompletion(result.state, false, '9|closed|error')
  assert.equal(result.outcome, null)
})

test('running tool calls produce start and finish deltas without message text', () => {
  const chat = {
    legacy: {
      runningCalls: [
        { callId: 'call-a', name: 'read' },
        { callId: 'call-b', name: 'grep' },
      ],
    },
  }
  const first = readRunningCalls(chat)
  const second = readRunningCalls({ legacy: { runningCalls: [{ callId: 'call-b' }, { callId: 'call-c' }] } })
  assert.equal(JSON.stringify(diffRunningCalls(first, second)), JSON.stringify({ started: ['call-c'], finished: ['call-a'] }))
  assert.equal(JSON.stringify(diffRunningCalls('', '')), JSON.stringify({ started: [], finished: [] }))
  assert.equal(readRunningCalls({ legacy: { runningCalls: [] } }), '')
  assert.equal(readRunningCalls(undefined), '')
})

test('DSH 0.4 tool-call nodes report root and nested running calls only', () => {
  const settledChild = { kind: 'tool-result', callId: 'child-done', subCalls: [] }
  const chat = {
    nodes: {
      values: () => [
        { kind: 'assistant-step', data: {} },
        {
          kind: 'tool-call',
          data: {
            root: {
              kind: 'tool-result',
              callId: 'root-done',
              subCalls: [settledChild, { phase: 'start', callId: 'child-run', name: 'grep', subCalls: [] }],
            },
          },
        },
        {
          kind: 'tool-call',
          data: {
            root: {
              phase: 'preparing',
              callId: 'root-run',
              name: 'read',
              subCalls: [{ phase: 'preparing', name: 'child-nameless', subCalls: [] }],
            },
          },
        },
        { kind: 'tool-call', data: { root: { kind: 'tool-result', callId: 'only-result', subCalls: [] } } },
      ],
    },
  }
  assert.equal(readRunningCalls(chat), ['child-run', 'root-run', 'child-nameless'].join('\u001f'))
  const next = {
    nodes: {
      values: () => [{
        kind: 'tool-call',
        data: { root: { phase: 'start', callId: 'root-run', subCalls: [] } },
      }],
    },
  }
  assert.equal(
    JSON.stringify(diffRunningCalls(readRunningCalls(chat), readRunningCalls(next))),
    JSON.stringify({ started: [], finished: ['child-run', 'child-nameless'] }),
  )
  assert.equal(readRunningCalls({ nodes: { values: () => [{ kind: 'tool-call', data: {} }] } }), '')
})

test('perpetual motion is power-gated and the ring repaint animation is stepped', () => {
  assert.ok(source.includes('html.cm-motion-powered:not(.cm-motion-hidden):not(.cm-motion-settled) { --cm-motion-play: running; }'))
  assert.ok(source.includes('animation: cm-ring-orbit 16s steps(110, end) infinite;'))
  assert.ok(source.includes('animation: cm-ring-orbit 1.15s steps(24, end) infinite;'))
  assert.ok(source.includes('animation-timing-function: steps(48, end);'))
  assert.ok(source.includes('offset-path: border-box;'))
  assert.ok(!source.includes('html:has(.cm-frame-layer[data-cm-power])'))
  assert.equal((source.match(/h\('style', null, CSS\)/g) || []).length, 1)
  assert.ok(source.includes('const MOTION_BUDGET_MS = 10000'))
  assert.ok(source.includes("root.classList.add('cm-motion-settled')"))
  assert.ok(source.includes('document.hasFocus()'))
})

test('aurora parallax writes to the ambient element rather than the whole overlay subtree', () => {
  assert.ok(source.includes("const ambient = layer.querySelector('.cm-ambient')"))
  assert.ok(source.includes("ambient.style.setProperty('--cm-tilt-x'"))
  assert.ok(!source.includes("layer.style.setProperty('--cm-tilt-x'"))
})

test('manifest admits the verified DSH 0.2.x, 0.3.x and 0.4.x range', () => {
  assert.equal(manifest.engines.dsh, '^0.2.0-rc.1 || ^0.3.0-rc.4 || ^0.4.0-rc.1')
  assert.equal(manifest.dsh.engines.dsh, manifest.engines.dsh)
})

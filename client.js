// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Martin

/**
 * Cobalt Motion - local-only DSH Web UI motion.
 * Ambient aurora, page rings, tool ripples, turn ignition/afterglow,
 * completion confetti and a subtle aurora parallax.
 */

(function () {
const TOOL_SEPARATOR = '\u001f'
const MOTION_BUDGET_MS = 10000

function readLastTurn(chat) {
  const order = chat && chat.timeline && chat.timeline.turnOrder
  if (!order || order.length === 0) return ''
  const turn = chat.timeline.turns.get(order[order.length - 1])
  if (!turn) return ''
  const kind = turn.end && turn.end.data && turn.end.data.reason ? turn.end.data.reason.kind : ''
  return turn.turn + '|' + turn.status + '|' + kind
}

function turnInfoParts(info) {
  const parts = info ? info.split('|') : []
  return {
    turnNo: parts[0] ? Number(parts[0]) : null,
    status: parts[1] || '',
    reason: parts[2] || '',
  }
}

function advanceCompletion(state, running, info) {
  const { turnNo, status, reason } = turnInfoParts(info)
  let baseline = state.baseline ?? null
  let opened = state.opened ?? null
  let celebratedTurn = state.celebratedTurn ?? null
  let endedTurn = state.endedTurn ?? null
  if (running) {
    if (!state.running) {
      baseline = turnNo
      opened = null
      celebratedTurn = null
      endedTurn = null
    }
    if (turnNo !== null && status === 'open') opened = turnNo
    return {
      state: { running: true, baseline, opened, celebratedTurn, endedTurn },
      celebrate: false,
      outcome: null,
    }
  }
  const eligible = turnNo !== null
    && ((opened !== null && turnNo === opened) || (baseline !== null && turnNo > baseline))
  let celebrate = false
  let outcome = null
  if (eligible && status === 'closed' && endedTurn !== turnNo) {
    endedTurn = turnNo
    if (reason === 'completed') {
      if (celebratedTurn !== turnNo) {
        celebratedTurn = turnNo
        celebrate = true
        outcome = 'complete'
      }
    } else if (reason === 'error') {
      outcome = 'error'
    }
  }
  return {
    state: { running: false, baseline, opened, celebratedTurn, endedTurn },
    celebrate,
    outcome,
  }
}

let lastCelebration = { key: '', at: 0 }

function claimCelebration(sessionId, turnNo) {
  const now = Date.now()
  const key = String(sessionId) + ':' + String(turnNo)
  if (lastCelebration.key === key && now - lastCelebration.at < 2000) return false
  lastCelebration = { key, at: now }
  return true
}

function isMainRunning(state) {
  if (!state || !state.byId) return false
  return Object.values(state.byId).some(row => row
    && row.running === true
    && (row.retainedBy.mainView ?? 0) > 0)
}

function collectRunningCalls(blocks, ids) {
  if (!Array.isArray(blocks)) return
  for (const block of blocks) {
    if (!block) continue
    if (block.kind !== 'tool-result') {
      const id = block.callId || block.name
      if (id) ids.push(id)
    }
    collectRunningCalls(block.subCalls, ids)
  }
}

/** A stable string of the current root/child tool call ids, for change detection. */
function readRunningCalls(chat) {
  // DSH 0.4 exposes root tool rows through the Chat snapshot's live node store.
  const nodes = chat && chat.nodes
  if (nodes && typeof nodes.values === 'function') {
    const ids = []
    for (const node of nodes.values()) {
      if (!node || node.kind !== 'tool-call' || !node.data) continue
      const root = node.data.root
      if (!root) continue
      if (root.kind !== 'tool-result') {
        const id = root.callId || root.name
        if (id) ids.push(id)
      }
      collectRunningCalls(root.subCalls, ids)
    }
    return ids.join(TOOL_SEPARATOR)
  }
  // DSH 0.2 and 0.3 expose the legacy running-call list.
  const calls = chat && chat.legacy && chat.legacy.runningCalls
  if (!Array.isArray(calls) || calls.length === 0) return ''
  return calls
    .map(call => call && (call.callId || call.name))
    .filter(Boolean)
    .join(TOOL_SEPARATOR)
}

/** Newly started and newly finished calls between two readRunningCalls() values. */
function diffRunningCalls(previous, current) {
  const before = previous ? previous.split(TOOL_SEPARATOR) : []
  const after = current ? current.split(TOOL_SEPARATOR) : []
  const beforeSet = new Set(before)
  const afterSet = new Set(after)
  return {
    started: after.filter(id => !beforeSet.has(id)),
    finished: before.filter(id => !afterSet.has(id)),
  }
}


window.__ModuleLoader__.load({
  id: 'dsh-cobalt-motion',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const CSS = `
@property --cm-ring-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }

@keyframes cm-page-orbit { to { offset-distance: 100%; } }
@keyframes cm-ring-orbit { to { --cm-ring-angle: 360deg; } }
@keyframes cm-aurora-a {
  0% { transform: translate3d(-5%, -5%, 0) scale(.94) rotate(0deg); }
  100% { transform: translate3d(9%, 11%, 0) scale(1.1) rotate(14deg); }
}
@keyframes cm-aurora-b {
  0% { transform: translate3d(6%, -4%, 0) scale(1.04) rotate(0deg); }
  100% { transform: translate3d(-9%, 9%, 0) scale(.92) rotate(-18deg); }
}
@keyframes cm-aurora-c {
  0% { transform: translate3d(-4%, 7%, 0) scale(.96) rotate(0deg); }
  100% { transform: translate3d(8%, -8%, 0) scale(1.12) rotate(14deg); }
}
@keyframes cm-aurora-d {
  0% { transform: translate3d(4%, 4%, 0) scale(.9) rotate(0deg); }
  100% { transform: translate3d(-7%, -9%, 0) scale(1.06) rotate(-11deg); }
}
@keyframes cm-stream-fall {
  0% { transform: translateY(-115%); opacity: 0; }
  12% { opacity: .95; }
  82% { opacity: .5; }
  100% { transform: translateY(260%); opacity: 0; }
}
@keyframes cm-divider-flow {
  0% { opacity: 0; transform: translateX(-100%); }
  6% { opacity: .8; }
  92% { opacity: .8; }
  100% { opacity: 0; transform: translateX(300%); }
}
@keyframes cm-ritual-ignite {
  0% { opacity: 0; transform: scale(.975); }
  18% { opacity: 1; }
  100% { opacity: 0; transform: scale(1.075); }
}
@keyframes cm-ritual-ignite-strong {
  0% { opacity: 0; transform: scale(.958); }
  14% { opacity: 1; }
  48% { opacity: .88; }
  100% { opacity: 0; transform: scale(1.105); }
}
@keyframes cm-rocket-launch {
  0% { opacity: 0; transform: translate(-50%, 16%) scale(.45); }
  9% { opacity: 1; }
  80% { opacity: 1; }
  100% { opacity: 0; transform: translate(-50%, calc(-1 * var(--cm-rocket-rise, 720px))) scale(1.08); }
}
@keyframes cm-rocket-flame {
  0% { opacity: .85; transform: translateX(-50%) scaleY(.72) scaleX(.88); }
  100% { opacity: 1; transform: translateX(-50%) scaleY(1.18) scaleX(1.06); }
}
@keyframes cm-rocket-trail-pulse {
  0% { opacity: .62; transform: translateX(-50%) scaleY(.96); }
  100% { opacity: .95; transform: translateX(-50%) scaleY(1.04); }
}
@keyframes cm-rocket-glints {
  0% { opacity: .3; transform: translateY(0) scale(.96); }
  100% { opacity: .95; transform: translateY(4px) scale(1.04); }
}
@keyframes cm-ritual-complete {
  0% { opacity: 0; transform: scale(.985); }
  16% { opacity: 1; }
  100% { opacity: 0; transform: scale(1.135); }
}
@keyframes cm-ritual-error {
  0% { opacity: 0; transform: scale(.99); }
  12% { opacity: 1; }
  100% { opacity: 0; transform: scale(1.055); }
}
@keyframes cm-ritual-wash {
  0% { opacity: 0; }
  18% { opacity: 1; }
  100% { opacity: 0; }
}

.cm-frame-layer {
  --cm-accent: var(--dsw-alias-link, #7aaaff);
  --cm-hot: color-mix(in srgb, var(--cm-accent) 42%, white);
  --cm-deep: color-mix(in srgb, var(--cm-accent) 58%, #1d4ed8);
  --cm-violet: color-mix(in srgb, var(--cm-accent) 46%, #8b5cf6);
  position: absolute;
  inset: 0;
  z-index: 30;
  pointer-events: none !important;
  overflow: hidden;
}

/* A slow aurora field hugs the edges while the middle stays clear for reading. */
.cm-ambient {
  position: absolute;
  inset: -12vmax;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  opacity: .72;
  transform: translate3d(calc(var(--cm-tilt-x, 0) * 12px), calc(var(--cm-tilt-y, 0) * 12px), 0);
  transition: transform .7s cubic-bezier(.22, .61, .36, 1), opacity .8s ease;
  -webkit-mask-image: radial-gradient(ellipse 68% 68% at 50% 50%, transparent 40%, rgba(0, 0, 0, .3) 64%, #000 94%);
  mask-image: radial-gradient(ellipse 68% 68% at 50% 50%, transparent 40%, rgba(0, 0, 0, .3) 64%, #000 94%);
  will-change: transform, opacity;
}
.cm-aurora {
  position: absolute;
  width: 62vmax;
  height: 62vmax;
  border-radius: 50%;
  pointer-events: none;
  opacity: .58;
  will-change: transform;
}
.cm-aurora--a {
  left: -12%;
  top: -42%;
  background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--cm-accent) 34%, transparent), color-mix(in srgb, var(--cm-accent) 12%, transparent) 48%, transparent 72%);
  animation: cm-aurora-a 34s ease-in-out infinite alternate;
}
.cm-aurora--b {
  right: -18%;
  top: -38%;
  background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--cm-violet) 30%, transparent), color-mix(in srgb, var(--cm-violet) 10%, transparent) 48%, transparent 72%);
  animation: cm-aurora-b 40s ease-in-out infinite alternate;
}
.cm-aurora--c {
  left: 8%;
  bottom: -48%;
  background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--cm-accent) 28%, transparent), color-mix(in srgb, var(--cm-accent) 10%, transparent) 46%, transparent 70%);
  animation: cm-aurora-c 37s ease-in-out infinite alternate;
}
.cm-aurora--d {
  right: -8%;
  bottom: -52%;
  background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--cm-hot) 21%, transparent), color-mix(in srgb, var(--cm-accent) 9%, transparent) 44%, transparent 68%);
  animation: cm-aurora-d 43s ease-in-out infinite alternate;
}

.cm-frame-edge {
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 0 1px rgba(125, 211, 252, 0.14), inset 0 0 26px rgba(37, 99, 235, 0.06);
}
.cm-frame-sweep {
  position: absolute;
  inset: 0;
  padding: 1.5px;
  overflow: hidden;
  pointer-events: none;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}
.cm-frame-rotor {
  position: absolute;
  left: 0;
  top: 0;
  width: 140px;
  height: 140px;
  border-radius: 50%;
  pointer-events: none;
  background: radial-gradient(circle, rgba(240, 249, 255, .95) 0%, rgba(125, 211, 252, .68) 14%, rgba(56, 189, 248, .28) 38%, rgba(56, 189, 248, 0) 70%);
  offset-path: border-box;
  offset-anchor: center;
  offset-distance: 0%;
  offset-rotate: 0deg;
  opacity: 0.75;
  animation: cm-page-orbit 16s linear infinite;
  transition: opacity 0.45s ease;
}

/* One slow cobalt pulse for the composer and the three columns. */
:where([data-composer-card])::before,
:where(div:has(> [data-rightbar-col]) > div:has(+ div + [data-rightbar-col]))::after,
:where(div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]))::after,
:where([data-sidebar-right-panel][data-sidebar-right-open])::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 12;
  padding: 1px;
  border-radius: inherit;
  pointer-events: none;
  background: conic-gradient(
    from var(--cm-ring-angle),
    rgba(56, 189, 248, 0) 0deg,
    rgba(56, 189, 248, 0) 44deg,
    rgba(96, 165, 250, 0.22) 62deg,
    #38bdf8 78deg,
    #7dd3fc 84deg,
    #2563eb 92deg,
    rgba(37, 99, 235, 0.16) 104deg,
    rgba(37, 99, 235, 0) 122deg,
    rgba(37, 99, 235, 0) 360deg
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: 0.5;
  animation: cm-ring-orbit 16s steps(110, end) infinite;
  transition: opacity 0.45s ease;
}

/* The ring pseudo-elements are absolute: their boxes must be positioned. */
div:has(> [data-rightbar-col]) > div:has(+ div + [data-rightbar-col]),
div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]),
[data-question-key] > section {
  position: relative;
}

/* A comet sweeps the conversation header's existing bottom divider. */
header[data-window-drag]:has([data-conversation-tabs]) {
  position: relative;
}
header[data-window-drag]:has([data-conversation-tabs])::after {
  content: "";
  position: absolute;
  left: 0;
  bottom: -1px;
  z-index: 40;
  width: 34%;
  height: 2px;
  border-radius: 999px;
  pointer-events: none;
  background: linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 24%, transparent) 24%, var(--dsw-alias-link, #7aaaff) 45%, #f8fbff 52%, var(--dsw-alias-link, #7aaaff) 59%, transparent 82%);
  box-shadow: 0 0 10px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 62%, transparent), 0 0 24px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 32%, transparent);
  opacity: .8;
  animation: cm-divider-flow 7.5s linear infinite;
  will-change: transform, opacity;
}

html.cm-motion-powered header[data-window-drag]:has([data-conversation-tabs])::after {
  animation-duration: 3.2s;
  box-shadow: 0 0 14px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 80%, transparent), 0 0 34px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 45%, transparent);
}

/* Engine state: every always-on ring gets faster, brighter and a touch wider. */
html.cm-motion-powered .cm-frame-rotor {
  animation-duration: 5.5s;
  opacity: 1;
}
html.cm-motion-powered .cm-frame-edge {
  box-shadow: inset 0 0 0 1px rgba(125, 211, 252, 0.28), inset 0 0 32px rgba(37, 99, 235, 0.15);
}
html.cm-motion-powered :where([data-composer-card])::before,
html.cm-motion-powered :where(div:has(> [data-rightbar-col]) > div:has(+ div + [data-rightbar-col]))::after,
html.cm-motion-powered :where(div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]))::after,
html.cm-motion-powered :where([data-sidebar-right-panel][data-sidebar-right-open])::after {
  padding: 1.5px;
  opacity: 1;
  animation-duration: 5.5s;
}
html.cm-motion-powered :where([data-composer-card])::before {
  animation-duration: 2.4s;
  animation-timing-function: steps(48, end);
}
html.cm-motion-powered [data-composer-card] {
  box-shadow: var(--dsw-elevation-soft, 0 1px 4px rgba(0, 0, 0, 0.12)), 0 0 24px rgba(56, 189, 248, 0.16);
}
html.cm-motion-powered .cm-ambient { opacity: .96; }
html.cm-motion-powered .cm-aurora--a { animation-duration: 12s; }
html.cm-motion-powered .cm-aurora--b { animation-duration: 15s; }
html.cm-motion-powered .cm-aurora--c { animation-duration: 14s; }
html.cm-motion-powered .cm-aurora--d { animation-duration: 17s; }

/* A soft vertical light band falls through the conversation column only while working. */
html.cm-motion-powered :where(div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]))::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 48%;
  z-index: 14;
  pointer-events: none;
  background: linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--cm-accent) 7%, transparent) 32%, color-mix(in srgb, var(--cm-accent) 16%, transparent) 51%, color-mix(in srgb, var(--cm-hot) 11%, transparent) 57%, transparent 100%);
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 20%, #000 80%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000 20%, #000 80%, transparent 100%);
  animation: cm-stream-fall 3.1s cubic-bezier(.35, .08, .3, 1) infinite;
  will-change: transform, opacity;
}

/* A pending DSH question is an attention state: a fast double comet and a stronger glow. */
[data-question-key] > section {
  box-shadow: var(--dsw-elevation-panel, 0 8px 24px rgba(0, 0, 0, 0.18)), 0 0 26px rgba(56, 189, 248, 0.28), 0 0 4px rgba(125, 211, 252, 0.55);
}
[data-question-key] > section::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 12;
  padding: 2px;
  border-radius: inherit;
  pointer-events: none;
  background: conic-gradient(
    from var(--cm-ring-angle),
    rgba(56, 189, 248, 0) 0deg,
    rgba(56, 189, 248, 0.45) 8deg,
    #38bdf8 14deg,
    #e0f2fe 20deg,
    #60a5fa 28deg,
    rgba(37, 99, 235, 0) 42deg,
    rgba(37, 99, 235, 0) 180deg,
    rgba(56, 189, 248, 0.45) 188deg,
    #38bdf8 194deg,
    #e0f2fe 200deg,
    #60a5fa 208deg,
    rgba(37, 99, 235, 0) 222deg,
    rgba(37, 99, 235, 0) 360deg
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
  filter: drop-shadow(0 0 4px rgba(56, 189, 248, 0.6));
  animation: cm-ring-orbit 1.15s steps(24, end) infinite;
}

.cm-confetti {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 2147483600;
}

/* A small episode layer: send ignition, tool ripples, completion afterglow, error flash. */
.cm-ritual {
  position: fixed;
  inset: 0;
  z-index: 2147483300;
  overflow: hidden;
  pointer-events: none;
}
.cm-ritual-ring {
  position: absolute;
  left: var(--cm-fx-x, 0px);
  top: var(--cm-fx-y, 0px);
  width: var(--cm-fx-w, 0px);
  height: var(--cm-fx-h, 0px);
  box-sizing: border-box;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 62%, transparent);
  border-radius: 24px;
  box-shadow: 0 0 28px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 26%, transparent), inset 0 0 20px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 10%, transparent);
  animation: cm-ritual-ignite .95s cubic-bezier(.16, .76, .3, 1) both;
  will-change: transform, opacity;
}
.cm-ritual-ring--late {
  animation-delay: .12s;
  opacity: 0;
}
.cm-ritual--ignite .cm-ritual-ring {
  border-width: 1.8px;
  border-color: color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 86%, transparent);
  box-shadow: 0 0 48px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 40%, transparent), 0 0 110px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 22%, transparent), inset 0 0 28px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 20%, transparent);
  animation-name: cm-ritual-ignite-strong;
  animation-duration: 1.18s;
}
.cm-ritual--ignite .cm-ritual-ring--late { animation-delay: .11s; }
.cm-ritual--ignite .cm-ritual-ring--blast { animation-delay: .24s; opacity: 0; border-width: 1px; }

.cm-rocket {
  position: absolute;
  left: calc(var(--cm-fx-x, 0px) + var(--cm-fx-w, 0px) - 82px);
  top: calc(var(--cm-fx-y, 0px) + var(--cm-fx-h, 0px) - 68px);
  z-index: 3;
  width: 56px;
  height: 68px;
  pointer-events: none;
  animation: cm-rocket-launch 1.85s cubic-bezier(.16, .76, .25, 1) both;
  filter: drop-shadow(0 0 12px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 80%, transparent)) drop-shadow(0 0 28px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 45%, transparent));
  will-change: transform, opacity;
}
.cm-rocket::after {
  content: "";
  position: absolute;
  inset: -24px;
  pointer-events: none;
  background:
    radial-gradient(circle at 22% 38%, #fff 0 1.4px, transparent 2.6px),
    radial-gradient(circle at 76% 52%, #7dd3fc 0 1.6px, transparent 3px),
    radial-gradient(circle at 30% 70%, #38bdf8 0 1.1px, transparent 2.2px),
    radial-gradient(circle at 70% 78%, #e0f2fe 0 1.2px, transparent 2.4px);
  animation: cm-rocket-glints .18s steps(2) infinite alternate;
}
.cm-rocket-art { display: block; width: 56px; height: 68px; overflow: visible; }
.cm-rocket-trail {
  position: absolute;
  left: 50%;
  top: 51px;
  width: 26px;
  height: var(--cm-rocket-rise, 720px);
  transform-origin: 50% 0;
  transform: translateX(-50%);
  pointer-events: none;
  border-radius: 999px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 72%, transparent) 0%, color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 26%, transparent) 22%, transparent 90%);
  filter: blur(4px);
  animation: cm-rocket-trail-pulse .26s ease-in-out infinite alternate;
}
.cm-rocket-flame {
  position: absolute;
  left: 50%;
  top: 52px;
  width: 19px;
  height: 36px;
  transform-origin: 50% 0;
  pointer-events: none;
  clip-path: polygon(50% 100%, 0 0, 100% 0);
  background: radial-gradient(ellipse at 50% 20%, #fff7cc 0, #7dd3fc 34%, #2563eb 70%, transparent 73%);
  animation: cm-rocket-flame .12s ease-in-out infinite alternate;
}
.cm-ritual--complete .cm-ritual-ring {
  border-width: 1.5px;
  border-color: color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 78%, transparent);
  animation-name: cm-ritual-complete;
  animation-duration: 1.65s;
}
.cm-ritual--error .cm-ritual-ring {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #f87171) 75%, transparent);
  box-shadow: 0 0 28px color-mix(in srgb, var(--dsw-alias-state-error-primary, #f87171) 22%, transparent);
  animation-name: cm-ritual-error;
  animation-duration: 1s;
}
.cm-ritual--tool .cm-ritual-ring {
  border-color: color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 42%, transparent);
  box-shadow: 0 0 18px color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 16%, transparent);
  animation-duration: .8s;
}
.cm-ritual-wash {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 38%, color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 15%, transparent) 88%, transparent 100%);
  animation: cm-ritual-wash 2.7s ease-out both;
  will-change: opacity;
}
.cm-ritual--error .cm-ritual-wash {
  background: radial-gradient(ellipse at center, transparent 42%, color-mix(in srgb, var(--dsw-alias-state-error-primary, #f87171) 14%, transparent) 91%, transparent 100%);
  animation-duration: 1.25s;
}
.cm-ritual--ignite .cm-ritual-wash {
  background: radial-gradient(ellipse at 50% 83%, color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 22%, transparent) 0%, color-mix(in srgb, var(--dsw-alias-link, #7aaaff) 9%, transparent) 36%, transparent 70%);
  animation-duration: 1.8s;
}

/* Color-only sidebar accents, using the palette of the context statistics charts. */
.pI_x6G_sidebarCol {
  --cm-sidebar-blue: #5b9cff;
  --cm-sidebar-teal: #2dd4bf;
  --cm-sidebar-amber: #fbbf24;
  --cm-sidebar-violet: #a78bfa;
  --cm-sidebar-orange: #fb923c;
  --cm-sidebar-emerald: #34d399;
  --cm-sidebar-pink: #f472b6;
  --cm-sidebar-sky: #38bdf8;
}
/* The new-session button gets a cobalt-to-violet fill. */
.pI_x6G_sidebarCol .hHd-Xa_newSession {
  background: linear-gradient(110deg, #2b50c9 0%, #5148e5 52%, #7c3aed 100%) !important;
  border-color: rgba(165, 180, 252, .55) !important;
  color: #f8fbff !important;
  box-shadow: 0 7px 22px rgba(79, 70, 229, .32), 0 0 18px rgba(56, 189, 248, .18), inset 0 1px 0 rgba(255, 255, 255, .2) !important;
}
.pI_x6G_sidebarCol .hHd-Xa_newSession:hover { filter: brightness(1.08) saturate(1.06); }
.pI_x6G_sidebarCol .hHd-Xa_newSession svg[data-icon="dsw-icon-new-chat-outline-medium"] { color: #fef08a !important; filter: drop-shadow(0 0 6px rgba(253, 224, 71, .55)); }
.pI_x6G_sidebarCol .hHd-Xa_newSessionShortcut { color: #e0f2fe !important; }

/* The wordmark gets a cyan-to-violet tint from the mark to the HARNESS badge. */
.pI_x6G_sidebarCol .hHd-Xa_brand { color: #7dd3fc !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandMark svg path,
.pI_x6G_sidebarCol .hHd-Xa_brandName svg g[clip-path*="whale-clip"] path { fill: #22d3ee !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > path:nth-of-type(1) { fill: #60a5fa !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > path:nth-of-type(2) { fill: #22d3ee !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > path:nth-of-type(3) { fill: #38bdf8 !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > path:nth-of-type(4) { fill: #60a5fa !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > path:nth-of-type(5) { fill: #818cf8 !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > path:nth-of-type(6) { fill: #a78bfa !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > path:nth-of-type(7) { fill: #a78bfa !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > path:nth-of-type(8) { fill: #c084fc !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > path:nth-of-type(9) { fill: #c084fc !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg > rect { fill: #7c3aed !important; }
.pI_x6G_sidebarCol .hHd-Xa_brandName svg g[clip-path*="badge-clip"] path { fill: #f5f3ff !important; }

/* The 8-color palette array repeats with a modulo so any number of entries stays colorful. */
.pI_x6G_sidebarCol .hHd-Xa_panelList > :nth-child(8n + 1) .hHd-Xa_panelGlyph { color: var(--cm-sidebar-blue) !important; }
.pI_x6G_sidebarCol .hHd-Xa_panelList > :nth-child(8n + 2) .hHd-Xa_panelGlyph { color: var(--cm-sidebar-teal) !important; }
.pI_x6G_sidebarCol .hHd-Xa_panelList > :nth-child(8n + 3) .hHd-Xa_panelGlyph { color: var(--cm-sidebar-amber) !important; }
.pI_x6G_sidebarCol .hHd-Xa_panelList > :nth-child(8n + 4) .hHd-Xa_panelGlyph { color: var(--cm-sidebar-violet) !important; }
.pI_x6G_sidebarCol .hHd-Xa_panelList > :nth-child(8n + 5) .hHd-Xa_panelGlyph { color: var(--cm-sidebar-orange) !important; }
.pI_x6G_sidebarCol .hHd-Xa_panelList > :nth-child(8n + 6) .hHd-Xa_panelGlyph { color: var(--cm-sidebar-emerald) !important; }
.pI_x6G_sidebarCol .hHd-Xa_panelList > :nth-child(8n + 7) .hHd-Xa_panelGlyph { color: var(--cm-sidebar-pink) !important; }
.pI_x6G_sidebarCol .hHd-Xa_panelList > :nth-child(8n + 8) .hHd-Xa_panelGlyph { color: var(--cm-sidebar-sky) !important; }
.pI_x6G_sidebarCol .hHd-Xa_panelGlyph svg { filter: drop-shadow(0 0 5px color-mix(in srgb, currentColor 42%, transparent)); }

/* Remaining sidebar controls inherit the same bright accent set. */
.pI_x6G_sidebarCol svg[data-icon="dsw-icon-panel-left-outline-regular"] { color: var(--cm-sidebar-blue) !important; }
.pI_x6G_sidebarCol svg[data-icon="dsw-icon-search-outline-regular"] { color: var(--cm-sidebar-amber) !important; }
.pI_x6G_sidebarCol svg[data-icon="dsw-icon-sliders-two-outline-regular"] { color: var(--cm-sidebar-violet) !important; }
.pI_x6G_sidebarCol svg[data-icon="dsw-icon-project-add-outline-regular"] { color: var(--cm-sidebar-emerald) !important; }
.pI_x6G_sidebarCol svg[data-icon="dsw-icon-folder-open-regular"] { color: var(--cm-sidebar-amber) !important; }
.pI_x6G_sidebarCol svg[data-icon="dsw-icon-clock-outline-regular"] { color: var(--cm-sidebar-amber) !important; }
.pI_x6G_sidebarCol svg[data-icon="dsw-icon-pin-fill-regular"] { color: #93c5fd !important; }
.pI_x6G_sidebarCol svg[data-icon="dsw-icon-ellipsis-outline-medium"] { color: #c084fc !important; }

/* Perpetual motion is opt-in: run only while the main task is active and the tab is visible. */
html.cm-motion-powered:not(.cm-motion-hidden):not(.cm-motion-settled) { --cm-motion-play: running; }
.cm-aurora,
.cm-frame-rotor,
:where([data-composer-card])::before,
:where(div:has(> [data-rightbar-col]) > div:has(+ div + [data-rightbar-col]))::after,
:where(div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]))::after,
:where([data-sidebar-right-panel][data-sidebar-right-open])::after,
:where(div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]))::before,
html.cm-motion-powered :where(div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]))::before,
header[data-window-drag]:has([data-conversation-tabs])::after {
  animation-play-state: var(--cm-motion-play, paused);
}
/* Leave the gradients visible, but stop their perpetual animations at rest. */
html:not(.cm-motion-powered) .cm-frame-rotor { animation: none; offset-distance: 68%; }
html:not(.cm-motion-powered) header[data-window-drag]:has([data-conversation-tabs])::after {
  animation: none;
  transform: translateX(95%);
  opacity: .45;
}
html:not(.cm-motion-powered) .cm-ambient,
html:not(.cm-motion-powered) .cm-aurora,
html.cm-motion-settled .cm-ambient,
html.cm-motion-settled .cm-aurora { will-change: auto; }
html.cm-motion-hidden [data-question-key] > section::after { animation-play-state: paused; }

@media (prefers-reduced-motion: reduce) {
  .cm-frame-rotor { animation: none; opacity: 0.35; }
  :where([data-composer-card])::before,
  :where(div:has(> [data-rightbar-col]) > div:has(+ div + [data-rightbar-col]))::after,
  :where(div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]))::after,
  :where([data-sidebar-right-panel][data-sidebar-right-open])::after,
  [data-question-key] > section::after {
    animation: none;
    opacity: 0.55;
  }
  .cm-ambient { opacity: .28; }
  .cm-aurora { animation: none; }
  html.cm-motion-powered :where(div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]))::before { display: none; }
  header[data-window-drag]:has([data-conversation-tabs])::after { display: none; }
  .cm-ritual, .cm-ritual-wash { display: none; }
  .cm-rocket { display: none; }
}
`

    function measureComposer() {
      const el = document.querySelector('[data-composer-card]')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }
    }

    function PageFrame({ useSessions }) {
      const powered = useSessions(isMainRunning)
      const layerRef = React.useRef(null)

      React.useEffect(() => {
        const root = document.documentElement
        root.classList.toggle('cm-motion-powered', Boolean(powered))
        root.classList.remove('cm-motion-settled')
        if (!powered) return undefined
        const timer = window.setTimeout(() => root.classList.add('cm-motion-settled'), MOTION_BUDGET_MS)
        return () => {
          window.clearTimeout(timer)
          root.classList.remove('cm-motion-powered')
          root.classList.remove('cm-motion-settled')
        }
      }, [powered])

      React.useEffect(() => {
        const root = document.documentElement
        const syncVisibility = () => root.classList.toggle('cm-motion-hidden', document.hidden || !document.hasFocus())
        syncVisibility()
        document.addEventListener('visibilitychange', syncVisibility)
        window.addEventListener('blur', syncVisibility)
        window.addEventListener('focus', syncVisibility)
        return () => {
          document.removeEventListener('visibilitychange', syncVisibility)
          window.removeEventListener('blur', syncVisibility)
          window.removeEventListener('focus', syncVisibility)
          root.classList.remove('cm-motion-hidden')
        }
      }, [])

      React.useEffect(() => {
        const layer = layerRef.current
        if (!layer) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const ambient = layer.querySelector('.cm-ambient')
        if (!ambient) return
        let raf = 0
        let x = 0
        let y = 0
        const apply = () => {
          raf = 0
          ambient.style.setProperty('--cm-tilt-x', (x / Math.max(1, window.innerWidth) * 2 - 1).toFixed(3))
          ambient.style.setProperty('--cm-tilt-y', (y / Math.max(1, window.innerHeight) * 2 - 1).toFixed(3))
        }
        const onMove = event => {
          if (event.pointerType === 'touch') return
          x = event.clientX
          y = event.clientY
          if (!raf) raf = window.requestAnimationFrame(apply)
        }
        const onLeave = () => {
          ambient.style.setProperty('--cm-tilt-x', '0')
          ambient.style.setProperty('--cm-tilt-y', '0')
        }
        window.addEventListener('pointermove', onMove, { passive: true })
        document.documentElement.addEventListener('pointerleave', onLeave)
        return () => {
          if (raf) window.cancelAnimationFrame(raf)
          window.removeEventListener('pointermove', onMove)
          document.documentElement.removeEventListener('pointerleave', onLeave)
        }
      }, [])

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', {
          ref: layerRef,
          className: 'cm-frame-layer',
          'data-cm-power': powered ? '' : undefined,
          'aria-hidden': 'true',
          style: { pointerEvents: 'none' },
        },
          h('div', { className: 'cm-ambient' },
            h('span', { className: 'cm-aurora cm-aurora--a' }),
            h('span', { className: 'cm-aurora cm-aurora--b' }),
            h('span', { className: 'cm-aurora cm-aurora--c' }),
            h('span', { className: 'cm-aurora cm-aurora--d' })
          ),
          h('div', { className: 'cm-frame-edge' }),
          h('div', { className: 'cm-frame-sweep' },
            h('div', { className: 'cm-frame-rotor' })
          )
        )
      )
    }

    function Confetti({ onDone }) {
      const canvasRef = React.useRef(null)

      React.useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas && canvas.getContext('2d')
        if (!canvas || !ctx) {
          onDone()
          return
        }
        const width = window.innerWidth
        const height = window.innerHeight
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
        canvas.width = Math.max(1, Math.round(width * dpr))
        canvas.height = Math.max(1, Math.round(height * dpr))
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        const colors = ['#38bdf8', '#60a5fa', '#818cf8', '#fbbf24', '#f472b6', '#34d399', '#e0f2fe']
        const count = Math.max(48, Math.min(80, Math.round(width / 15)))
        const particles = []
        for (let i = 0; i < count; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.55
          const speed = 360 + Math.random() * 680
          particles.push({
            x: width * (0.5 + (Math.random() - 0.5) * 0.16),
            y: height - 40 - Math.random() * 24,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            w: 4 + Math.random() * 5,
            h: 6 + Math.random() * 8,
            color: colors[i % colors.length],
            rotation: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 16,
            drift: 0.6 + Math.random() * 1.4,
            phase: Math.random() * Math.PI * 2,
            age: 0,
            life: 1.35 + Math.random() * 0.8,
            round: Math.random() < 0.28,
          })
        }

        let raf = 0
        let last = performance.now()
        const started = last
        const draw = (now) => {
          const dt = Math.min((now - last) / 1000, 0.033)
          last = now
          ctx.clearRect(0, 0, width, height)
          let alive = 0
          for (const p of particles) {
            if (p.life <= 0) continue
            p.age += dt
            p.life -= dt
            if (p.life <= 0) continue
            p.vy += 1250 * dt
            p.vx *= Math.exp(-1.2 * dt)
            p.x += p.vx * dt + Math.sin(p.age * 7 * p.drift + p.phase) * 26 * dt
            p.y += p.vy * dt
            p.rotation += p.spin * dt
            if (p.y > height + 24) {
              p.life = 0
              continue
            }
            alive++
            ctx.save()
            ctx.globalAlpha = Math.min(1, p.life / 0.35)
            ctx.translate(p.x, p.y)
            ctx.rotate(p.rotation)
            ctx.fillStyle = p.color
            if (p.round) {
              ctx.beginPath()
              ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2)
              ctx.fill()
            } else {
              ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
            }
            ctx.restore()
          }
          if (alive > 0 && now - started < 2300) raf = window.requestAnimationFrame(draw)
          else {
            ctx.clearRect(0, 0, width, height)
            onDone()
          }
        }
        raf = window.requestAnimationFrame(draw)
        return () => { window.cancelAnimationFrame(raf) }
      }, [])

      return h('canvas', { ref: canvasRef, className: 'cm-confetti', 'aria-hidden': 'true' })
    }

    function RocketArt() {
      return h('svg', { className: 'cm-rocket-art', viewBox: '0 0 48 58', 'aria-hidden': 'true' },
        h('defs', null,
          h('linearGradient', { id: 'cm-rb', x1: '24', y1: '2', x2: '24', y2: '43', gradientUnits: 'userSpaceOnUse' },
            h('stop', { offset: '0', stopColor: '#f8fbff' }),
            h('stop', { offset: '.42', stopColor: '#7dd3fc' }),
            h('stop', { offset: '1', stopColor: '#2563eb' })
          ),
          h('linearGradient', { id: 'cm-rf', x1: '4', y1: '29', x2: '44', y2: '49', gradientUnits: 'userSpaceOnUse' },
            h('stop', { offset: '0', stopColor: '#60a5fa' }),
            h('stop', { offset: '1', stopColor: '#1d4ed8' })
          )
        ),
        h('path', { d: 'M24 2C31 9 35 18 35 29V41H13V29C13 18 17 9 24 2Z', fill: 'url(#cm-rb)', stroke: '#dbeafe', strokeWidth: '1.2', strokeLinejoin: 'round' }),
        h('path', { d: 'M13 29C8 32 5 39 4 49L13 44Z', fill: 'url(#cm-rf)', stroke: '#7dd3fc', strokeWidth: '.8', strokeLinejoin: 'round' }),
        h('path', { d: 'M35 29C40 32 43 39 44 49L35 44Z', fill: 'url(#cm-rf)', stroke: '#7dd3fc', strokeWidth: '.8', strokeLinejoin: 'round' }),
        h('path', { d: 'M13 36H35', stroke: '#bae6fd', strokeWidth: '.8', opacity: '.65', fill: 'none' }),
        h('circle', { cx: '24', cy: '24', r: '5.2', fill: '#0c4a6e', stroke: '#bae6fd', strokeWidth: '1.2' }),
        h('circle', { cx: '22.3', cy: '22.3', r: '1.4', fill: '#e0f2fe' }),
        h('path', { d: 'M18 41H30L27.8 46H20.2Z', fill: '#38bdf8', stroke: '#bae6fd', strokeWidth: '.7', strokeLinejoin: 'round' })
      )
    }

    function Ritual({ kind, geometry, onDone }) {
      const doneRef = React.useRef(onDone)
      doneRef.current = onDone
      React.useEffect(() => {
        const delay = kind === 'complete' ? 2800 : kind === 'error' ? 1300 : kind === 'tool' ? 900 : kind === 'ignite' ? 2400 : 1100
        const timer = window.setTimeout(() => doneRef.current(), delay)
        return () => window.clearTimeout(timer)
      }, [kind])

      return ReactDOM.createPortal(
        h('div', {
          className: 'cm-ritual cm-ritual--' + kind,
          'aria-hidden': 'true',
          style: {
            '--cm-fx-x': geometry.x + 'px',
            '--cm-fx-y': geometry.y + 'px',
            '--cm-fx-w': geometry.w + 'px',
            '--cm-fx-h': geometry.h + 'px',
            '--cm-rocket-rise': Math.max(240, geometry.y + geometry.h + 80) + 'px',
          },
        },
          h('span', { className: 'cm-ritual-ring' }),
          kind === 'tool' ? null : h('span', { className: 'cm-ritual-ring cm-ritual-ring--late' }),
          kind === 'ignite' ? h('span', { className: 'cm-ritual-ring cm-ritual-ring--blast' }) : null,
          kind === 'complete' || kind === 'error' || kind === 'ignite' ? h('span', { className: 'cm-ritual-wash' }) : null,
          kind === 'ignite' ? h('span', { className: 'cm-rocket' },
            h('span', { className: 'cm-rocket-trail' }),
            h('span', { className: 'cm-rocket-flame' }),
            h(RocketArt)
          ) : null
        ),
        document.body
      )
    }

    function SessionEffects({ useSession, useChat, sessionId }) {
      const running = Boolean(useSession(snapshot => snapshot && snapshot.running))
      const turnInfo = useChat(readLastTurn)
      const callInfo = useChat(readRunningCalls)
      const state = React.useRef({ running: false, baseline: null, opened: null, celebratedTurn: null, endedTurn: null })
      const previousSession = React.useRef(sessionId)
      const wasRunning = React.useRef(running)
      const lastCalls = React.useRef(null)
      const [burst, setBurst] = React.useState(0)
      const [ritual, setRitual] = React.useState(null)
      const [ripple, setRipple] = React.useState(null)

      if (previousSession.current !== sessionId) {
        previousSession.current = sessionId
        state.current = { running: false, baseline: null, opened: null, celebratedTurn: null, endedTurn: null }
        wasRunning.current = running
        lastCalls.current = null
      }

      const fireRitual = React.useCallback(kind => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const geometry = measureComposer()
        if (!geometry) return
        setRitual(prev => ({ kind, key: (prev && prev.key || 0) + 1, geometry }))
      }, [])

      React.useEffect(() => {
        const result = advanceCompletion(state.current, running, turnInfo)
        state.current = result.state
        if (result.outcome === 'complete' && result.celebrate) {
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
          const turnNo = turnInfoParts(turnInfo).turnNo
          if (!claimCelebration(sessionId, turnNo)) return
          setBurst(n => n + 1)
          fireRitual('complete')
        } else if (result.outcome === 'error') {
          const turnNo = turnInfoParts(turnInfo).turnNo
          if (claimCelebration(sessionId + ':error', turnNo)) fireRitual('error')
        }
      }, [running, turnInfo, sessionId, fireRitual])

      React.useEffect(() => {
        const started = running && !wasRunning.current
        wasRunning.current = running
        if (started) fireRitual('ignite')
      }, [running, fireRitual, sessionId])

      React.useEffect(() => {
        if (lastCalls.current === null) {
          lastCalls.current = callInfo
          return
        }
        const change = diffRunningCalls(lastCalls.current, callInfo)
        lastCalls.current = callInfo
        if (change.started.length === 0 && change.finished.length === 0) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const geometry = measureComposer()
        if (!geometry) return
        setRipple(prev => ({ key: (prev && prev.key || 0) + 1, geometry }))
      }, [callInfo, sessionId])

      return h(React.Fragment, null,
        burst > 0 ? ReactDOM.createPortal(
          h(Confetti, { key: burst, onDone: () => setBurst(0) }),
          document.body
        ) : null,
        ritual ? ReactDOM.createPortal(
          h(Ritual, {
            key: ritual.key,
            kind: ritual.kind,
            geometry: ritual.geometry,
            onDone: () => setRitual(current => current && current.key === ritual.key ? null : current),
          }),
          document.body
        ) : null,
        ripple ? ReactDOM.createPortal(
          h(Ritual, {
            key: ripple.key,
            kind: 'tool',
            geometry: ripple.geometry,
            onDone: () => setRipple(current => current && current.key === ripple.key ? null : current),
          }),
          document.body
        ) : null
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'dsh-cobalt-motion-frame',
          order: 90,
        }, PageFrame))
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'dsh-cobalt-motion-session',
          order: 90,
        }, SessionEffects))

      },
    }
  },
})
return {
  readLastTurn,
  advanceCompletion,
  isMainRunning,
  readRunningCalls,
  diffRunningCalls,
}
})()

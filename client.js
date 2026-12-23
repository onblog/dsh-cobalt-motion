// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Martin

/**
 * Cobalt Motion - local-only DSH Web UI motion.
 * A page-edge light orbit, a composer ring while a task runs, and completion confetti.
 */

(function () {
function readLastTurn(chat) {
  const order = chat && chat.timeline && chat.timeline.turnOrder
  if (!order || order.length === 0) return ''
  const turn = chat.timeline.turns.get(order[order.length - 1])
  if (!turn) return ''
  const kind = turn.end && turn.end.data && turn.end.data.reason ? turn.end.data.reason.kind : ''
  return turn.turn + '|' + turn.status + '|' + kind
}

function advanceCompletion(state, running, info) {
  const parts = info ? info.split('|') : []
  const turnNo = parts[0] ? Number(parts[0]) : null
  const status = parts[1] || ''
  const reason = parts[2] || ''
  let baseline = state.baseline ?? null
  let opened = state.opened ?? null
  let celebratedTurn = state.celebratedTurn ?? null
  if (running) {
    if (!state.running) {
      baseline = turnNo
      opened = null
      celebratedTurn = null
    }
    if (turnNo !== null && status === 'open') opened = turnNo
    return { state: { running: true, baseline, opened, celebratedTurn }, celebrate: false }
  }
  const eligible = turnNo !== null
    && ((opened !== null && turnNo === opened) || (baseline !== null && turnNo > baseline))
  let celebrate = false
  if (eligible && status === 'closed' && reason === 'completed' && celebratedTurn !== turnNo) {
    celebratedTurn = turnNo
    celebrate = true
  }
  return { state: { running: false, baseline, opened, celebratedTurn }, celebrate }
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

window.__ModuleLoader__.load({
  id: 'dsh-cobalt-motion',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const CSS = `
@property --cm-ring-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }

@keyframes cm-page-orbit { to { transform: rotate(360deg); } }
@keyframes cm-ring-orbit { to { --cm-ring-angle: 360deg; } }

.cm-frame-layer {
  position: absolute;
  inset: 0;
  z-index: 30;
  pointer-events: none !important;
  overflow: hidden;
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
  left: 50%;
  top: 50%;
  width: 160vmax;
  height: 160vmax;
  margin: -80vmax 0 0 -80vmax;
  pointer-events: none;
  background: conic-gradient(
    rgba(56, 189, 248, 0) 0deg,
    rgba(56, 189, 248, 0) 44deg,
    rgba(96, 165, 250, 0.24) 62deg,
    #38bdf8 78deg,
    #7dd3fc 84deg,
    #2563eb 92deg,
    rgba(37, 99, 235, 0.18) 104deg,
    rgba(37, 99, 235, 0) 122deg,
    rgba(37, 99, 235, 0) 360deg
  );
  opacity: 0.55;
  animation: cm-page-orbit 16s linear infinite;
  will-change: transform;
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
  animation: cm-ring-orbit 16s linear infinite;
  transition: opacity 0.45s ease;
}

/* The ring pseudo-elements are absolute: their boxes must be positioned. */
div:has(> [data-rightbar-col]) > div:has(+ div + [data-rightbar-col]),
div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]),
[data-question-key] > section {
  position: relative;
}

/* Engine state: every always-on ring gets faster, brighter and a touch wider. */
html:has(.cm-frame-layer[data-cm-power]) .cm-frame-rotor {
  animation-duration: 5.5s;
  opacity: 1;
}
html:has(.cm-frame-layer[data-cm-power]) .cm-frame-edge {
  box-shadow: inset 0 0 0 1px rgba(125, 211, 252, 0.28), inset 0 0 32px rgba(37, 99, 235, 0.15);
}
html:has(.cm-frame-layer[data-cm-power]) :where([data-composer-card])::before,
html:has(.cm-frame-layer[data-cm-power]) :where(div:has(> [data-rightbar-col]) > div:has(+ div + [data-rightbar-col]))::after,
html:has(.cm-frame-layer[data-cm-power]) :where(div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]))::after,
html:has(.cm-frame-layer[data-cm-power]) :where([data-sidebar-right-panel][data-sidebar-right-open])::after {
  padding: 1.5px;
  opacity: 1;
  animation-duration: 5.5s;
}
html:has(.cm-frame-layer[data-cm-power]) :where([data-composer-card])::before {
  animation-duration: 2.4s;
}
html:has(.cm-frame-layer[data-cm-power]) [data-composer-card] {
  box-shadow: var(--dsw-elevation-soft, 0 1px 4px rgba(0, 0, 0, 0.12)), 0 0 24px rgba(56, 189, 248, 0.16);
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
  animation: cm-ring-orbit 1.15s linear infinite;
}

.cm-confetti {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 2147483600;
}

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
}
`

    function PageFrame({ useSessions }) {
      const powered = useSessions(isMainRunning)
      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', {
          className: 'cm-frame-layer',
          'data-cm-power': powered ? '' : undefined,
          'aria-hidden': 'true',
          style: { pointerEvents: 'none' },
        },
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
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = Math.max(1, Math.round(width * dpr))
        canvas.height = Math.max(1, Math.round(height * dpr))
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        const colors = ['#38bdf8', '#60a5fa', '#818cf8', '#fbbf24', '#f472b6', '#34d399', '#e0f2fe']
        const count = Math.max(64, Math.min(140, Math.round(width / 11)))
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
          if (alive > 0 && now - started < 2800) raf = window.requestAnimationFrame(draw)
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

    function SessionEffects({ useSession, useChat, sessionId }) {
      const running = useSession(snapshot => snapshot.running)
      const turnInfo = useChat(readLastTurn)
      const state = React.useRef({ running: false, baseline: null, opened: null, celebratedTurn: null })
      const [burst, setBurst] = React.useState(0)

      React.useEffect(() => {
        const result = advanceCompletion(state.current, running, turnInfo)
        state.current = result.state
        if (!result.celebrate) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const turnNo = turnInfo.split('|')[0]
        if (!claimCelebration(sessionId, turnNo)) return
        setBurst(n => n + 1)
      }, [running, turnInfo, sessionId])

      return h(React.Fragment, null,
        h('style', null, CSS),
        burst > 0 ? ReactDOM.createPortal(
          h(Confetti, { key: burst, onDone: () => setBurst(0) }),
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
return { readLastTurn, advanceCompletion, isMainRunning }
})()

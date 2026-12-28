# Architecture

`dsh-cobalt-motion` is a client-only visual bundle with two tiny entry points:

- `index.js` is the Host module. Its `apply` is intentionally empty; the bundle exists to load the Client module.
- `client.js` registers one module with `window.__ModuleLoader__.load` and exposes its slot components through `ctx.slots`.

## Slots

| Slot | Component | Inputs | Responsibility |
| --- | --- | --- | --- |
| `shell.overlay` | `PageFrame` | `useSessions(isMainRunning)` | Render the aurora, aurora parallax, page-edge orbit, rings, the single `<style>` block and running-state attribute. |
| `conversation.composer.dock` | `SessionEffects` | `useSession`, `useChat`, `sessionId` | Track the active turn and tool calls; render confetti, ignition/afterglow/error and tool-ripple portals. |

`PageFrame` uses only the main-view session list state. `SessionEffects` is mounted once per session view and keeps its own completion, ritual and ripple state in refs and React state.

## Completion and ripple state

`readLastTurn(chat)` returns `turn|status|reason` from the newest turn. `advanceCompletion(state, running, info)` then:

1. On the transition from not-running to running, records the newest turn as the baseline.
2. Records any open turn while running.
3. On a later closed turn that is the opened/newer turn and has reason `completed`, fires exactly once per turn with outcome `complete`.
4. An `error` outcome is also emitted once for that turn; the effect paints a red ripple.
5. `aborted`, `max-tokens` and already settled turns do nothing.

`claimCelebration(sessionId, turnNo)` is a process-local two-second guard for duplicate session views. `isMainRunning(sessions)` returns true only when a running session has a positive `retainedBy.mainView` count.

`readRunningCalls(chat)` joins the ids of running root and nested tool calls into a short string. On DSH 0.4 it walks `tool-call` nodes from `chat.nodes.values()` and their `subCalls`; on DSH 0.2/0.3 it reads `chat.legacy.runningCalls`. `diffRunningCalls(previous, current)` reports started and finished ids. `SessionEffects` fires one small ripple on a non-empty delta; it never reads the call arguments or result.

## Visual layer

- The CSS is emitted once as a `<style>` element inside `PageFrame`, so unloading the plugin removes it. It retains the previous rings and adds:
  - `.cm-ambient` with four `.cm-aurora` fields masked away from the reading center; their drift is paused at rest;
  - a pointer listener that writes only two unitless parallax custom properties on `.cm-ambient`, replacing them at most once per animation frame;
  - a `::before` light band on the conversation column, present only while the overlay has `data-cm-power`;
  - portal-based `.cm-ritual` rings for ignition, completion, error and tool ripples, and a completion `.cm-ritual-wash` afterglow. Ignition adds a third delayed ring, a cobalt wash and a 56 px inline-SVG `.cm-rocket` launched from the send side. Its `.cm-rocket-trail` uses the `--cm-rocket-rise` value measured from the composer to the top of the viewport, so the flame and trail climb the full window height.
- The running state is represented by `data-cm-power` on the overlay layer and mirrored to `html.cm-motion-powered`; `document.hidden` and window focus loss mirror `html.cm-motion-hidden`. A 10-second timer adds `html.cm-motion-settled` after a run has stayed active (cleared when the run ends), so a long task keeps only static gradients and short micro-effects. A shared `--cm-motion-play` custom property pauses every perpetual animation unless the main task runs, the window is visible and focused, and the budget has not expired. Static gradients remain at rest, and paused states clear animated `will-change` hints on the aurora.
- Ring gradients remain aligned to their rectangular masks: rotating the masked pseudo itself would rotate the frame. Instead the registered `--cm-ring-angle` is advanced with `steps(...)` only while awake, at about 20 fps (110 steps for the 5.5s column rings, 48 for the 2.4s composer ring, 24 for the 1.15s question ring). This removes per-frame style and gradient repaints without changing the ring geometry.
- The page-edge orbit is a 140 px radial glow bead. `.cm-frame-rotor` travels the viewport border with `offset-path: border-box` and animated `offset-distance`, replacing the 160vmax rotating conic layer; it rests at 68% while idle.
- The conversation header (`header[data-window-drag]:has([data-conversation-tabs])`) gets an `::after` comet: a masked 2px linear-gradient sliver animates with `cm-divider-flow` along the existing bottom rule. It is 7.5s when awake, 3.2s while powered, leaves a faint static line at rest, and is hidden under reduced motion.
- A CSS-only `.pI_x6G_sidebarCol` block recolors the left sidebar: an eight-color chart palette for the global-panel glyphs via repeating `:nth-child(8n + i)` rules (any number of entries cycles), additional `data-icon` accents for workspace controls, per-glyph fills for the DeepSeek HARNESS SVG, and a blue-to-violet gradient on `.hHd-Xa_newSession`. It only sets colors, fills, borders, shadows and filters; it adds no DOM or metadata.
- Accent colors derive from the Host's `--dsw-alias-link` token, with a cobalt fallback. The existing ring gradients remain cobalt.
- Confetti is a `<canvas>` fixed to the viewport via `ReactDOM.createPortal(..., document.body)`. It uses `requestAnimationFrame`, caps the device pixel ratio at 1.5, draws 48–80 particles, and stops after at most 2.3 seconds.
- `prefers-reduced-motion: reduce` disables ring/aurora rotation, hides the light band, and skips all flash, ripple and confetti paths.

## Privacy and failure boundaries

The module makes no network requests and uses no browser storage, cookies, telemetry, settings or user preferences. It reads session metadata only: running flags, main-view retention, the newest turn number/status/end reason, a session id and running tool-call ids (or names). It never reads message bodies, reasoning text, tool arguments or tool results.

The DOM selectors follow the DSH Web UI and are not versioned public APIs. Missing markers cause that ring to be absent; the plugin does not throw. The support range has been verified across the DSH 0.2.x lines, `0.3.0-rc.4` and `0.4.0-rc.1`; a DSH upgrade should still be checked in a real browser before widening the manifest range.

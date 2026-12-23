# Architecture

`dsh-cobalt-motion` is a client-only decoration bundle with two tiny entry points:

- `index.js` is the Host module. Its `apply` is intentionally empty; the bundle exists to load the Client module.
- `client.js` registers one module with `window.__ModuleLoader__.load` and exposes its slot components through `ctx.slots`.

## Slots

| Slot | Component | Inputs | Responsibility |
| --- | --- | --- | --- |
| `shell.overlay` | `PageFrame` | `useSessions(isMainRunning)` | Render the page-edge light, the shared `<style>` block and the running-state attribute. |
| `conversation.composer.dock` | `SessionEffects` | `useSession`, `useChat`, `sessionId` | Track the active turn and render the completion confetti portal. |

`PageFrame` uses only the main-view session list state. `SessionEffects` is mounted once per session view and keeps its own completion state in a ref.

## Completion state

`readLastTurn(chat)` returns a short string containing the newest turn's number, status and end reason: `turn|status|reason`. `advanceCompletion(state, running, info)` then:

1. On the transition from not-running to running, records the current newest turn as the baseline.
2. Records any open turn while running.
3. On a later closed turn that is the opened/newer turn and has reason `completed`, fires exactly once per turn.
4. Never fires for `aborted`, `error`, `max-tokens` or an already completed old turn.

`claimCelebration(sessionId, turnNo)` is a process-local two-second guard for duplicate session views. `isMainRunning(sessions)` returns true only when a running session has a positive `retainedBy.mainView` count.

## Visual layer

- The CSS is emitted as a `<style>` element inside each slot component, so unloading the plugin removes it.
- The page frame, composer, conversation column, sidebars and pending question use transparent pseudo-elements or overlay elements above the Host UI. They never paint an opaque background.
- The frame rotates a large conic gradient inside a masked 1.5 px border. Column and composer rings animate a registered `--cm-ring-angle` custom property.
- A running state is represented by `data-cm-power` on the overlay layer and `html:has(...)` selectors speed up, brighten and widen the rings.
- Confetti is a `<canvas>` fixed to the viewport via `ReactDOM.createPortal(..., document.body)`. It uses `requestAnimationFrame`, a device-pixel-ratio cap of 2, and stops after at most 2.8 seconds.
- `prefers-reduced-motion: reduce` disables all ring animations and skips the confetti path entirely.

## Privacy and failure boundaries

The module has no network, storage, cookie or settings access. It reads session metadata only: running flags, main-view retention, the newest turn number/status/end reason and a session id. It never reads message bodies or text.

The DOM selectors are tied to the current DSH Web UI (`0.3.0-rc.4`) and are not versioned public APIs. Missing markers cause that ring to be absent; the plugin does not throw. A DSH upgrade should be checked in a real browser before widening the manifest range.

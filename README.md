<div align="center">

<img src="icon.svg" width="76" height="76" alt="dsh-cobalt-motion icon">

# dsh-cobalt-motion · 钴蓝流光

**Turn work into a light show: aurora, rings, ripples, ignition, afterglow and confetti for the DeepSeek Harness Web UI.**

🇨🇳 <a href="README.zh-CN.md">中文</a> · 🇺🇸 English

`dsh-cobalt-motion` 0.4.1 · DSH `^0.2.0-rc.1 || ^0.3.0-rc.4 || ^0.4.0-rc.1` · macOS / Linux / Windows · AGPL-3.0-only

<img src="https://raw.githubusercontent.com/onblog/dsh-cobalt-motion/main/docs/images/cobalt-motion-en.png" alt="DeepSeek Harness Web UI with a cobalt aurora, light rings and colorful left sidebar" width="960">

</div>

---

`dsh-cobalt-motion` turns the DeepSeek Harness Web UI into a living cobalt workspace. A slow aurora breathes around the page, rings orbit the composer and columns, each running tool call sends a ripple from the composer, sending a message ignites the field, and a completed turn leaves an afterglow under the confetti. The aurora shifts slightly with a fine pointer.

## Features

- **Ambient aurora**: four soft cobalt fields frame the reading area. They are static at rest and drift faster and brighter while the main task runs.
- **Rings and orbit**: the composer, conversation column, and both sidebars (when open) carry a matching cobalt edge; the page perimeter carries a small glow bead. They hold a static frame while idle and wake while the main task runs in a visible tab.
- **Header divider flow**: a thin cobalt comet sweeps along the conversation header's bottom rule under the tabs while running; at rest the rule keeps a faint static glow.
- **Colorful left sidebar**: color-only CSS accents map the panel and control icons to a repeating eight-color context-chart palette (any number of entries cycles), tint the whale and DeepSeek HARNESS wordmark cyan-to-violet, and give the New Session button a cobalt-to-violet gradient. The sidebar markup is unchanged.
- **Running state**: when the current main-view session is running, the rings, aurora and page orbit animate faster and shine brighter, and a faint light band falls through the conversation column.
- **Idle pause**: perpetual motion is paused when the main view is idle, the tab is hidden or the window is unfocused; the static gradients stay visible. A running task gets a 10-second motion budget and then settles to the same static frame while the task continues. Ring updates are stepped to about 20 fps only while active, and the perimeter uses a 140 px glow bead instead of a rotated full-screen conic layer.
- **Tool ripples**: a short ring leaves the composer whenever a running tool call starts or finishes. Only call ids (or names) are compared.
- **Send ignition**: when a session starts running, three bright rings flash around the composer, a cobalt flash washes upward, and a larger rocket lifts off from the send side, climbs to the top of the viewport with an animated flame, and leaves a long glowing trail.
- **Completion afterglow + confetti**: a successfully completed turn leaves a rising confetti burst and a two-to-three second edge afterglow. Aborted, failed and max-token turns do not celebrate.
- **Error flash**: a turn that closes with reason `error` sends a single red ripple and fades.
- **Attention ring**: a pending DSH question gets a faster two-comet ring and a stronger glow.
- **Aurora parallax**: a fine pointer gently shifts the aurora. There is no pointer glow, and the cursor shape, focus behavior and text caret are unchanged.
- **Reduced motion**: `prefers-reduced-motion: reduce` stops rotations, hides the light band, and skips all flash/ripple/confetti effects.
- **Local and private**: no network requests, telemetry, browser storage or cookies. It reads only session metadata through public slot props: running flags, the newest turn's status/end reason, and running tool-call ids. It never reads message text, reasoning text, tool arguments or tool results.
- **Zero configuration**: enable Cobalt Motion in Settings → Plugins; there is no settings page. Disabling or uninstalling the bundle removes every effect.

## Requirements

| Item | Requirement |
| --- | --- |
| Host | DSH `^0.2.0-rc.1 \|\| ^0.3.0-rc.4 \|\| ^0.4.0-rc.1` |
| Node.js | `>=20` |
| Operating systems | macOS, Linux, Windows |
| Runtime dependencies | None; React and ReactDOM come from DSH's shared module table |
| Install-time build scripts | None |

## Install

### From npm (recommended)

```bash
dsh plugin --profile web add dsh-cobalt-motion
dsh --profile web --dump-config   # a dsh-cobalt-motion row means it is installed
dsh --profile web                 # restart, then enable Cobalt Motion in Settings → Plugins if needed
```

### From GitHub (pinned)

```bash
dsh plugin --profile web add "github:onblog/dsh-cobalt-motion#<commit>"
```

### From a local checkout

```bash
dsh plugin --profile web add ./dsh-cobalt-motion
```

### Uninstall

```bash
dsh plugin --profile web remove dsh-cobalt-motion
```

## Usage

- Open a conversation. The aurora, page-edge bead and column rings stay in a quiet static frame while idle; motion wakes only while the current task runs in a visible tab.
- Send a message or run a task in the current main-view session. The field switches to the running state: the rings accelerate, the aurora brightens, and the light band descends through the conversation column.
- Each start or finish of a running tool call sends a ripple from the composer.
- A running session in the background does not trigger the running state.
- When a DSH question dialog is pending, its card gets the brighter double ring. The ring disappears with the dialog.
- When a turn ends with `completed`, confetti rises from the composer and a cobalt afterglow washes around the page for a few seconds. The same turn never celebrates twice; a short guard also suppresses duplicate events from two mounted sessions.
- A turn that ends with reason `error` answers with a short red ripple.

## Compatibility and design

- Verified in DSH `0.2.0-rc.1`, `0.2.1-rc.5`, `0.2.2-rc.5`, `0.2.3-alpha.4`, `0.3.0-rc.4` and `0.4.0-rc.1`. The plugin relies on the same `shell.overlay` and `conversation.composer.dock` slots and standard props (`useSessions`, `useSession`, `useChat`, `sessionId`) across all three lines.
- The rings and ripples are styled from DSH's current DOM markers (`data-composer-card`, `data-rightbar-col`, `data-sidebar-right-panel`, `data-question-key`). These are not versioned public APIs, so a DSH upgrade may require selector updates; the plugin fails softly if a marker is absent.
- Tool ripples come from running tool-call ids in the `useChat` snapshot: `legacy.runningCalls` on DSH 0.2/0.3, and `tool-call` nodes including nested `subCalls` on DSH 0.4. No message body is consulted.
- The confetti canvas and ritual rings are mounted outside the clipped composer card. The aurora parallax uses transform-only tracking, capped to one animation frame at a time.
- The effects are transparent overlays over the Host's own surfaces, so the active light or dark DSH theme remains visible underneath. The aurora derives its accent from `--dsw-alias-link`.
- The Host half is an empty `apply`; the Client module owns all effects. No user preference is stored.

## Project layout

```text
client.js             Client module: aurora, rings, ripples, ignition, afterglow and confetti
index.js              Host entry (no-op; the Client module owns the effects)
cordis.patch.yml      Bundle patch that inserts the plugin row
locale/               Plugin metadata (title, description, detail path)
detail/               Plugin detail document (English / Chinese)
docs/                 Architecture notes and screenshots
icon.svg              Original project icon
test/                 Node test runner suite
scripts/verify.mjs    Pre-publish consistency check
```

## Development

```bash
npm test          # Node test runner: completion rules, tool-call deltas and session detection
npm run verify    # manifest / locale / detail / icon / screenshot / source checks
npm run check     # both
npm pack --dry-run
```

CI runs the suite on Ubuntu, macOS and Windows with Node 20, 22 and 24, then checks the packed file list.

If you change the package name, update `name` in `package.json`, the `id` in the `__ModuleLoader__.load` call in `client.js`, and the plugin row `name` in `cordis.patch.yml` together.

## Not included

- No configurable cursor styles, custom cursor upload, color picker, speed or intensity slider, or sound.
- The aurora parallax follows a fine pointer only; effects follow the main-view session only.
- No telemetry, network requests, browser storage or message-text access.
- No per-session or per-workspace motion profiles.

## Third-party components

None. The plugin uses the `react` and `react-dom` modules supplied by DSH's shared module table. All styles, canvas drawing and the icon are part of this repository.

## License

Copyright (C) 2026 Martin.

`dsh-cobalt-motion` is released under the [GNU Affero General Public License v3.0 only](LICENSE) (`AGPL-3.0-only`). You may use, modify and redistribute it, but a modified version offered over a network must also offer its source under the same license, and there is no warranty.

For uses that cannot comply with the AGPL — closed-source redistribution, or hosting a modified version without publishing its source — a separate commercial license is available. Contact the maintainer through [GitHub](https://github.com/onblog) to discuss terms.

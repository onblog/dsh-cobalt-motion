<div align="center">

<img src="icon.svg" width="76" height="76" alt="dsh-cobalt-motion icon">

# dsh-cobalt-motion · 钴蓝流光

**Cobalt light rings, a powered-up running state and completion confetti for the DeepSeek Harness Web UI.**

🇨🇳 <a href="README.zh-CN.md">中文</a> · 🇺🇸 English

`dsh-cobalt-motion` 0.2.1 · DSH `^0.3.0-rc.4` · macOS / Linux / Windows · AGPL-3.0-only

<img src="https://raw.githubusercontent.com/onblog/dsh-cobalt-motion/main/docs/images/cobalt-motion-en.png" alt="DeepSeek Harness Web UI with cobalt light rings and completion confetti" width="960">

</div>

---

`dsh-cobalt-motion` is a small visual plugin for DeepSeek Harness. It adds slow cobalt light to the Web UI: the window frame, the composer card, the conversation column, and the sidebars. While a task is running, the glow speeds up; when a completed turn ends, a short confetti burst rises from the composer. There is nothing to configure.

## Features

- **Cobalt light frame**: a thin, slow light orbits the outer edge of the page.
- **Always-on rings**: the composer, conversation column, and both sidebars (when open) carry a subtle matching ring.
- **Running state**: when the current main-view session is running, the rings animate faster, shine brighter, and become slightly wider.
- **Attention ring**: a pending DSH question gets a faster two-comet ring and a stronger glow.
- **Completion confetti**: only a turn that closes with reason `completed` launches a short burst; aborted, failed, and max-token turns do not.
- **Reduced motion**: `prefers-reduced-motion: reduce` stops the ring animations and skips confetti.
- **Local and private**: no network requests, storage, cookies, settings, or message-body access. It reads only session state and the last turn's end reason.
- **Zero configuration**: enable it in Settings → Plugins; disabling or uninstalling it removes every effect.

## Requirements

| Item | Requirement |
| --- | --- |
| Host | DSH `^0.3.0-rc.4` |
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

- Open a conversation. The page-edge and column rings are always active while the plugin is enabled.
- Send a message or run a task in the current main-view session. The rings switch to the running state until that session stops.
- A running session in the background does not trigger the running state.
- When a DSH question dialog is pending, its card gets the brighter double ring. The ring disappears with the dialog.
- When a turn ends with `completed`, confetti rises from the composer for one to two seconds. The same turn never celebrates twice; a short guard also suppresses duplicate events from two mounted sessions.
- With the system's **Reduce motion** preference enabled, rings do not rotate and no confetti is launched.

## Compatibility and design

- Tested with DSH `0.3.0-rc.4`. The plugin relies on the current `shell.overlay` and `conversation.composer.dock` slots and on their standard `useSessions`, `useSession`, `useChat`, and `sessionId` props.
- The rings are styled from DSH's current DOM markers (`data-composer-card`, `data-rightbar-col`, `data-sidebar-right-panel`, `data-rightbar-open`, `data-question-key`). These are not versioned public APIs, so a DSH upgrade may require selector updates; the plugin fails softly if a marker is absent.
- The confetti canvas is mounted through a React portal to `document.body`, because the composer dock is inside a contained card and cannot host a fixed overlay.
- The effects are transparent overlays over the Host's own surfaces, so the active light or dark DSH theme remains visible underneath.
- No settings are stored. The Host half is a no-op `apply`; the Client module owns all three effects.

## Project layout

```text
client.js             Client module: frame layer, rings, session state and confetti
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
npm test          # Node test runner: completion rules and session detection
npm run verify    # manifest / locale / detail / icon / screenshot / source checks
npm run check     # both
npm pack --dry-run
```

CI runs the suite on Ubuntu, macOS and Windows with Node 20, 22 and 24, then checks the packed file list.

If you change the package name, update `name` in `package.json`, the `id` in the `__ModuleLoader__.load` call in `client.js`, and the plugin row `name` in `cordis.patch.yml` together.

## Not included

- No color, speed, intensity, or sound settings.
- No persistence or logging.
- No effect for background sessions; the running state follows the main-view session only.
- No external assets, services, or dependencies.

## Third-party components

None. The plugin uses the `react` and `react-dom` modules supplied by DSH's shared module table. All styles, canvas drawing, and the icon are part of this repository.

## License

Copyright (C) 2026 Martin.

`dsh-cobalt-motion` is released under the [GNU Affero General Public License v3.0 only](LICENSE) (`AGPL-3.0-only`). You may use, modify and redistribute it, but a modified version offered over a network must also offer its source under the same license, and there is no warranty.

For uses that cannot comply with the AGPL — closed-source redistribution, or hosting a modified version without publishing its source — a separate commercial license is available. Contact the maintainer through [GitHub](https://github.com/onblog) to discuss terms.

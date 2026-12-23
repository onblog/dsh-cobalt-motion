# dsh-cobalt-motion

Cobalt Motion is a small, local-only visual layer for the DeepSeek Harness Web UI. It adds slow cobalt light to the page, composer, conversation column and sidebars; speeds the glow up while the current session runs; highlights a pending question; and launches a short confetti burst when a turn completes.

## What you see

- **Page frame**: a thin rotating light travels around the outer edge of the page, with a faint ambient border.
- **Always-on rings**: the composer card, conversation column and both sidebars (when open) carry a slow matching ring.
- **Running state**: while the main-view session is running, every ring animates faster, shines brighter and becomes slightly wider. The composer also gets a soft glow.
- **Question prompt**: a pending DSH question card gets two fast cobalt comets and a stronger glow until the question can no longer be seen.
- **Completion confetti**: when a turn closes with `completed`, a one-to-two second confetti burst launches from the composer. Aborted, errored and max-token turns do not fire. The same turn never fires twice, and a short guard de-duplicates events across two mounted session views.
- **Reduced motion**: with `prefers-reduced-motion: reduce`, rotations stop, ring opacity is lowered and confetti is skipped.

## Behaviour and privacy

- No network requests, storage, cookies, telemetry or settings.
- The page frame reads only the session list's running flags and main-view retention. The session effects read the current session's running flag and the last turn's status and end reason. Message text is never read.
- No configuration is required. Enabling the bundle is enough; disabling or uninstalling it removes every registry entry, style and mounted effect.
- The Host entry is a no-op. All effects live in the Client module and use only the public slot registry (`shell.overlay` and `conversation.composer.dock`).

## Compatibility and limits

- Declared for DSH `^0.3.0-rc.4`; tested on `0.3.0-rc.4`.
- The rings are styled from current DSH DOM markers such as `data-composer-card`, `data-rightbar-col`, `data-sidebar-right-panel`, `data-rightbar-open` and `data-question-key`. Those markers are not a versioned public API, so a DSH upgrade may require selector updates. A missing marker simply makes that ring disappear.
- The confetti canvas is mounted with a React portal to `document.body`, because the composer dock lives inside a clipped card and cannot host a fixed full-window canvas.
- No per-user settings, sounds, persistence, background-session effects or external assets are provided.

## License

`AGPL-3.0-only`, with a separate commercial license for uses that cannot comply with it.

# dsh-cobalt-motion

Cobalt Motion is a small, local-only motion layer for the DeepSeek Harness Web UI. It wraps everyday work in slow cobalt light: an ambient aurora, orbit rings around the page and composer, ripples for running tool calls, a send ignition, and completion afterglow with confetti. There is no settings page.

## What you see

- **Ambient aurora**: four soft cobalt fields frame the central reading area. They are static at rest and brighten and move faster while a task runs.
- **Rings and orbit**: the page perimeter, composer card, conversation column and both sidebars (when open) carry a matching light edge. The edge is static at rest; when the main task runs in a visible tab, the rings rotate and a small glow bead travels the page perimeter.
- **Header divider flow**: a thin cobalt comet sweeps the conversation header's bottom rule under the tabs while the current task runs; at rest the rule keeps a faint static glow.
- **Colorful left sidebar**: a color-only CSS pass gives the left-sidebar panel and control icons a repeating chart-inspired eight-color palette for any number of entries, the whale mark a cyan tint, the DeepSeek HARNESS wordmark a cyan-to-violet gradient and the New Session button a cobalt-to-violet gradient. No sidebar markup or layout changes.
- **Running state**: while the main-view session is running, every ring animates faster, shines brighter and becomes slightly wider; a faint light band falls through the conversation column.
- **Idle pause**: perpetual motion stops while the main view is idle, the tab is hidden or the window is unfocused, leaving static gradients behind. A running task gets a 10-second motion budget and then settles to static while the task continues. Active ring updates are stepped to about 20 fps, and the page perimeter is a glow bead rather than a rotating full-screen cone layer.
- **Tool ripples**: when a running tool call starts or finishes, a short ring leaves the composer. Only call ids (or names) are compared.
- **Send ignition**: when the current session starts running, the composer flashes three bright rings and a cobalt wash, then a larger rocket lifts off from the send side, climbs all the way to the top of the viewport with an animated flame, and leaves a long glowing light trail.
- **Completion afterglow and confetti**: when a turn closes with `completed`, a one-to-two second confetti burst launches from the composer and a two-to-three second edge afterglow washes over the page. Aborted, errored and max-token turns do not celebrate. The same turn never fires twice, and a short guard de-duplicates events across two mounted session views.
- **Error flash**: a turn that closes with reason `error` dies into a single red ripple.
- **Question prompt**: a pending DSH question card gets two fast cobalt comets and a stronger glow until the question can no longer be seen.
- **Aurora parallax**: a fine pointer gently shifts the aurora. There is no pointer glow, and the cursor shape, focus behavior and text caret are unchanged.
- **Reduced motion**: with `prefers-reduced-motion: reduce`, rotations stop, the light band is hidden, and flash, ripple and confetti effects are skipped.

## Behaviour and privacy

- No network requests, telemetry, cookies, browser storage, settings or user preferences are used.
- The page frame reads only the session list's running flags and main-view retention. The session effects read the current session's running flag, the last turn's status and end reason, and the current running tool-call ids (or names). Message text, reasoning text, tool arguments and tool results are never read.
- Disabling or uninstalling the bundle removes every registry entry, style and mounted effect.
- The Host entry is an empty `apply`. All visual effects live in the Client module and use the public `shell.overlay` and `conversation.composer.dock` slots.

## Compatibility and limits

- Declared for DSH `^0.2.0-rc.1 || ^0.3.0-rc.4 || ^0.4.0-rc.1`; verified on DSH `0.2.0-rc.1`, `0.2.1-rc.5`, `0.2.2-rc.5`, `0.2.3-alpha.4`, `0.3.0-rc.4` and `0.4.0-rc.1`.
- The rings and beam are styled from current DSH DOM markers such as `data-composer-card`, `data-rightbar-col`, `data-sidebar-right-panel` and `data-question-key`. Those markers are not a versioned public API, so a DSH upgrade may require selector updates. A missing marker simply makes that ring disappear.
- The confetti canvas and ritual rings are mounted with a React portal to `document.body`, because the composer dock lives inside a clipped card and cannot host a fixed full-window overlay.
- There are no configurable cursor styles, speed or intensity sliders, sounds, per-session effect settings or background-session running effects.

## License

`AGPL-3.0-only`, with a separate commercial license for uses that cannot comply with it.

# dsh-cobalt-motion development notes

## Scope

- `dsh-cobalt-motion` is a local-only visual bundle for the DeepSeek Harness Web UI: ambient aurora, rings, tool ripples, send ignition, completion afterglow and confetti.
- Use only public Client extension points: `window.__ModuleLoader__.load`, `ctx.slots.inject`, `ctx.slots.register`, the slot components' standard props and public Host slots.
- Do not add a Host HTTP endpoint, network request, browser storage, cookies, telemetry, a settings page or a config field.
- Do not read message bodies. Session metadata is limited to running flags, main-view retention, the newest turn's number/status/end reason, a session id and running tool-call ids (or names).
- Do not restyle the mouse cursor and do not add a pointer glow. The aurora parallax is visual motion only; the cursor shape, focus behavior and text caret stay unchanged.

## Code conventions

- ESM only. The Host entry is `index.js`; the Client module is a plain factory registered through `window.__ModuleLoader__.load`. There is no build step.
- Do not add runtime dependencies. React and ReactDOM come from DSH's shared module table.
- Write code comments, identifiers and user-visible UI text in English.
- New source files start with `SPDX-License-Identifier: AGPL-3.0-only` and `Copyright (C) 2026 Martin`.
- Register slots inside `apply` through `ctx.slots.inject` so plugin disposal removes them. Keep the factory itself free of side effects.
- The page frame reads the main-view session list. The per-session effect uses the `conversation.composer.dock` slot props and keeps its state in a ref. Tool ripples compare `legacy.runningCalls` ids only.
- Confetti and ritual rings must portal outside the clipped composer card. Aurora parallax writes only two custom properties, at most once per animation frame.
- Respect `prefers-reduced-motion: reduce` for every new animation: no rotation, light band, flash, ripple or confetti.

## Visual contract

- The rings and beam depend on DSH's DOM markers: `data-composer-card`, `data-rightbar-col`, `data-sidebar-right-panel`, `data-question-key`, and the `:has(...)` structural selectors built from them.
- These markers are not versioned public APIs. Treat selector changes as an upgrade risk: verify in a real DSH Web UI and keep a missing marker non-fatal.
- Layers must stay transparent and pointer-events-none. Never paint over Host surfaces or block clicks.
- Keep the plugin's CSS custom properties prefixed with `cm-` and use DSH `--dsw-*` tokens where a Host theme value is needed. `--dsw-alias-link` is the accent source for the aurora.

## Metadata and licensing

- The package name `dsh-cobalt-motion` appears in three places that must stay in sync: `package.json` `name`, the id in `client.js` `__ModuleLoader__.load`, and the plugin row `name` in `cordis.patch.yml`.
- Keep `locale/*.json`, `detail/`, `icon.svg`, `screenshots.json` and the `dsh` metadata in `package.json` consistent. Use real repository URLs only.
- The project is `AGPL-3.0-only` with a separate commercial option. Do not add incompatible dependencies or assets.
- Do not commit private paths, credentials, private conversation text, company names or exports.

## Verification

- Before committing, run `npm run check` and `npm pack --dry-run`.
- Check the plugin in a real DSH Web UI from the supported range (`0.2.x`, `0.3.0-rc.4` and `0.4.0-rc.1`): enable it in Settings → Plugins, inspect a conversation with the plugin off and on, then disable it and confirm the effects are gone.
- Check both light and dark Host themes and `prefers-reduced-motion: reduce`.
- Keep screenshot files at or below 200 KiB and update `screenshots.json` when adding or replacing one.
- For completion changes, update `test/completion.test.mjs` and cover duplicate events, aborted/error/max-token turns and a completed turn after a fast run. For tool ripples, cover started/finished id deltas without message text.

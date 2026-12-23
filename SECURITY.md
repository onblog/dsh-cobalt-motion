# Security policy

## Supported versions

The latest `0.3.x` release receives security fixes.

## Reporting a vulnerability

Please use GitHub's **private vulnerability reporting** (Security → Report a vulnerability) instead of a public issue. Include the affected version, a minimal reproduction, and the impact you observed. Do not include private conversation text, credentials or production hostnames; redact screenshots and logs first.

## Security model

`dsh-cobalt-motion` is a client-only visual decoration. It has no HTTP endpoint, network request, telemetry, cookie, browser storage, settings page or external image asset.

- It reads only session metadata through the public slot props: running flags, main-view retention, the newest turn's number/status/end reason, a session id and running tool-call ids (or names). It never reads message bodies, reasoning text, tool arguments or tool results.
- It renders only its own fixed-position elements, CSS and a canvas. All overlays are `pointer-events: none` and cannot intercept clicks. It does not change the mouse cursor.
- It uses the `react` and `react-dom` modules supplied by DSH's shared module table; it does not load remote scripts, styles or images.
- DOM selectors target the current DSH Web UI and are not a versioned public API. If a marker is absent, that effect quietly does not render; no user data is exposed.
- The Host entry is an empty `apply`. The bundle adds no server-side route, config field or privileged capability.

## Dependencies

None. There are no runtime or build-time npm dependencies; React and ReactDOM are supplied by the Host runtime.

# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [0.4.1] - 2026-12-28

### Added

- Support DSH 0.4.x alongside 0.2.x and 0.3.x. The manifest now accepts `^0.2.0-rc.1 || ^0.3.0-rc.4 || ^0.4.0-rc.1`.

### Fixed

- Read running tool calls from the DSH 0.4 Chat node store (`tool-call` rows and nested `subCalls`) so tool ripples keep working, while keeping the `legacy.runningCalls` path for DSH 0.2/0.3.

### Compatibility

- Verified in DSH `0.4.0-rc.1` with the existing slots, standard props and DOM markers; 0.2.x and 0.3.x support is unchanged.

## [0.4.0] - 2026-12-25

### Added

- Support DSH 0.2.x alongside 0.3.x. The manifest now accepts `^0.2.0-rc.1 || ^0.3.0-rc.4`; verified in DSH `0.2.0-rc.1`, `0.2.1-rc.5`, `0.2.2-rc.5`, `0.2.3-alpha.4` and `0.3.0-rc.4` with the same slots, standard props, DOM markers and animations.

## [0.3.4] - 2026-12-24

### Changed

- Add a 10-second motion budget for continuous ambient effects during a running task. After the budget, the scene settles to its static gradients while the task keeps running; short ignition, tool-ripple, completion and error effects still play. The budget resets when the run ends.
- Also pause motion when the browser window loses focus, not only when its tab is hidden.

## [0.3.3] - 2026-12-24

### Changed

- Stop perpetual motion at idle and while the tab is hidden, leaving only static gradients. A running main-view session wakes the aurora, rings and header flow; the tab visibility listener stops them again on minimize or tab switch.
- Lower the most expensive animation cost: quantize the conic ring angle to about 20 fps while active instead of repainting every frame, replace the 160vmax rotating conic page layer with a 140 px glow bead on an `offset-path` border, and scope parallax custom properties to `.cm-ambient`.
- Reduce sustained work: replace power-state `html:has(...)` lookups with a root class, emit one shared `<style>` element instead of two, and cap confetti at 80 particles, DPR 1.5 and 2.3 seconds.

## [0.3.2] - 2026-12-24

### Changed

- Re-release of 0.3.1 as 0.3.2 for npm mirror synchronization, with the refreshed English and Chinese README screenshots. No runtime behavior changes.

### Compatibility

- Targets DSH `^0.3.0-rc.4`; tested on `0.3.0-rc.4`.

## [0.3.1] - 2026-12-23

### Added

- Color-only left-sidebar accents: a repeating eight-color chart palette for any number of panel entries, a tinted DeepSeek HARNESS wordmark and a cobalt-to-violet New Session button. The sidebar markup is unchanged.

### Compatibility

- Targets DSH `^0.3.0-rc.4`; tested on `0.3.0-rc.4`.

## [0.3.0] - 2026-12-23

### Added

- An ambient cobalt aurora around the page, themed by the Host link accent.
- A cobalt comet sweeping the conversation header's bottom divider, faster during a running task.
- A running-state light band falling through the conversation column.
- Tool ripples triggered by running tool-call ids, plus completion/error afterglow flashes.
- A stronger send ignition: three bright rings, a cobalt wash, and a larger animated rocket that climbs from the send side to the top of the viewport with a long glowing trail.
- A subtle aurora parallax. The cursor shape itself is unchanged.

### Changed

- Completion, error and tool-ripple triggers use the session's public timeline metadata and running tool-call ids only. No message text is read.

### Compatibility

- Targets DSH `^0.3.0-rc.4`; tested on `0.3.0-rc.4`.

## [0.2.1] - 2026-12-23

### Added

- First public release of Cobalt Motion for the DSH Web UI.
- A slow cobalt light frame around the page, with matching rings on the composer, conversation column and sidebars.
- A faster, brighter running state driven by the main-view session.
- A brighter double ring while a DSH question is pending.
- A one-to-two second completion confetti burst for turns that close with reason `completed`.
- Reduced-motion handling and a client-only privacy model with no network, storage, settings or message-body access.
- Bilingual documentation, bundle metadata, tests and a pre-publish verification script.

### Compatibility

- Targets DSH `^0.3.0-rc.4`; tested on `0.3.0-rc.4`.

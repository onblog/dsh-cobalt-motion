# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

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

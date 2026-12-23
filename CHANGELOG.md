# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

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

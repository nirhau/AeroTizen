# December 26 local integration refresh

The newest verified published **launcher** tag is `launcher-v3.9.0` (`8f97fd3`).
GitHub's latest overall release is CLI-only `cli-v3.3.0`. The official main branch
was verified and fetched at `eabdd4e43c79b9a6eac5ccb36b610274d08bd47d`; it is an **unreleased**
launcher base, still declaring version 3.9.0. It has 28 commits since the tag, including
TV update support, Tizen 10 watcher recovery, Continue Watching metadata freeze fixes,
RTL header and HDMI spacing, Retro theme, six locale additions and updated branding.

## Local changes preserved

Replayed all 16 commits from `8b2cf47` (the preserved local 3.9 candidate), retaining
weather localization, shared-file Continue Watching, adaptive icon backgrounds, compact
icons and names, theme previews, HDMI row/order/pin/rename/status, active-source preview
and stale-disconnected-source rejection. Kept the upstream Retro theme and lower-case
branding, and added the 25 local message keys to six newly added locales with English
fallback. Prior private/experimental work and distinct device-related tests remain scoped
as described in `local-3.9-integration.md`. Fixed inherited Windows preview alias recursion
and CRLF-sensitive release-key test; no signing credential or public key changed by local commits.

## Build channels

Use **`npm run build:local`**; the candidate is in `dist/launcher-local`. This explicitly
identifies itself in About as a local integration, removes the official install and check
controls, does not process cached official updates, prevents the early handover redirect to a
stored official launcher, and does not instantiate the official installer. Official updater
code remains intact in the ordinary `npm run build` test build, which must not be installed as
our customized candidate. An official release can replace our local features if installed
through the official CLI; do not run it as a local upgrade. No official release or certificate
pretended. No TV signing or installation was attempted.

## Verification

- `npm run build` and `npm run build:local`: succeeded, ES2018 shipped scripts verified.
- Node suite: 740 passed, one skipped; full component suite with local guard: 289 passed.
- Packaged service: 78/78 Watcher integration tests passed, plus 14 Node test cases passed and one skipped.
- Lint: passed after replay fixes and scoped lint passed for guard changes.
- Browser: final targeted **14/14** passed in a clean isolated headless Chrome browser,
  using localhost and mocked TV APIs: Hebrew HDMI spacing, HDMI viewer launch,
  remote ESC return, stale disconnected-input prevention, long header layout, clock ordering,
  RTL wallpapers/weather spacing and preferences persistence. Initial two failures were traced
  to refused static asset connections and passed on a serial higher-backlog server rerun.
- Compiled local bundle marker present; official package download URL and release public key
  absent; stored-launcher handover bundle empty. The original official updater tests passed
  on the ordinary build before the local channel guard.

Physical Samsung input behavior, supported app shared files, Bluetooth/remote hardware,
actual updater installation, certificate compatibility and signed WGT are not verified.
Retain the previous 3.9 checkpoint as rollback. Re-run the integration against a newly
published launcher tag when available and verify physical TV readiness before a separate
installation decision.

# Local 3.9 launcher candidate

Base: official launcher 3.9.0 (8f97fd3). This is a local candidate, not a published release or a proven TV installation.

## Feature selection
Commits are listed in application order. The integrated branch is the tested composition; the single-feature cherry-picks have not all been tested on bare 3.9.

| Commit | Feature | Dependencies and scope |
| --- | --- | --- |
| 820183a | Israeli weather place names; Hebrew Celsius default | Independent weather feature; does not override an explicit saved unit. |
| bcb8e17 | Opt-in Continue Watching via a supported app's shared file | Independent. Does not replace upstream native sources. The matching source app must actually produce the feed. Keep this adapter private pending review of identifiers and permission to publish. |
| 46b9dfe | Adaptive backgrounds for package icons | Keeps upstream extended edges for eligible banner-shaped large art; chooses a sampled backdrop for other package art. Does not stretch all artwork. |
| 5831b7b | Appearance: compact art, app label sizing/placement | Stacks on artwork. |
| 2f38a3c | Visual appearance and theme previews | Stacks on appearance settings. |
| 77e378e | Allow input tiles in Home app row | Base for the following input-management features. |
| 2477b46 | Reorder tiles together with apps | Home-row input base. |
| 2910532 | Pin/rename from input menu | Input base and ordering. |
| 4532181 | Distinguish connection from pin state | Stacks on input menu. |
| 7df1728 | Themed input icons, Hebrew name recognition, status style | Stacks on displayed status. |
| 1f0c5d5 | Featured Now Playing input preview | Needs featured Home/input composition. Uses the source actually reported by the TV; cannot magically recover an unknown previous source. |
| c761203 | Hebrew: HDMI inputs, not outputs; clearer action labels | Keeps upstream Hebrew and RTL; layers five wording corrections across new and existing labels. |
| ae56c2a | Formatting and import order | No intentional behavior change. |
| 1bc6100 | Reject explicitly disconnected featured sources | Companion fix for Now Playing. Keep both; user should see a fallback if no usable source is reported. |

The former private Hebrew file had 390 leaf keys versus 404 in upstream; 368 keys overlapped and 166 wordings differed. Upstream is the base. All 25 newly introduced keys exist in all 13 locale catalogs with matching interpolation names. Some newly added strings use English fallback.

## Other local work accounted for
The key local Bluetooth service and settings stylesheet are already identical to upstream. The old QA checkout also contains a synthetic REMOTE/XBOX selector and focus diagnostics; do not ship its test controls. The separate CW checkout has prior committed work ported by the adapter above. The Now Playing worktree's launcher changes are ported; its separate experimental device-side bridge and privileged probes are not part of this branch. Original worktrees were not rewritten.

## Verification boundaries
Strict typing and production compilation succeeded; shipped JavaScript passes the project's ES2018 parse check. Full Node suite: 700 passed, one skipped. Component suite: 249 passed. Eight targeted browser scenarios passed across runs: Bluetooth remote navigation in English/Arabic/Hebrew, persisted Continue Watching, HDMI viewer launch, Escape back to Home, unplug at stale-tile activation, and language fallback/persistence. Browser tests used installed headless Chromium and mocked platform APIs, not Samsung hardware.

No signed package, physical TV installation, real video frame, Bluetooth pairing, broadcaster feed, or real shared-file source was tested. For TV QA: inspect a real supported banner and a transparent square icon; confirm Hebrew/RTL and input reorder; test the featured picture while switching sources, disconnecting HDMI or obscuring the tile; check the staging and source apps before relying on their shared-file exchange. Do not replace a working installed build until a separate TV test is authorized.

Local changes are intentionally unpublished. Generic patches may be reviewed for upstream separately. Do not include real device information, private diagnostics, local certificates or a user's media in any public contribution.

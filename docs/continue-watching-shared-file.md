# Continue Watching from any app

An app can put its own cards in AeroTizen's Continue Watching row without root, a store ID or a launcher
update. The app declares a small JSON file, keeps it up to date, and opens the right item when a card is
chosen.

## 1. Declare the feed

Add this to the app's `config.xml` and give it the file privileges (`filesystem.write` to publish,
`filesystem.read` to open it):

```xml
<tizen:metadata key="aerotizen.continue_feed" value="documents/MyApp/continue-watching.json"/>
<tizen:privilege name="http://tizen.org/privilege/filesystem.write"/>
```

The value must be `documents/<folder>/<file>.json`: one folder, letters, digits, dot, dash or underscore,
no `..`. Anything else is ignored. The launcher lists the app under Settings → Apps → Continue Watching.
It stays off until you turn the app on there.

## 2. Write the file

Write it with `tizen.filesystem` whenever a resume point changes. Keep it small (under 1 MB, 200 records).

```json
{
  "schema_version": 1,
  "app_id": "XxXxXxXxXx.MyApp",
  "records": [
    {
      "app_id": "XxXxXxXxXx.MyApp",
      "content_id": "r1a2b3c4d",
      "content_title": "Episode title",
      "season": 1,
      "episode": 2,
      "duration": 3600,
      "playback": 600,
      "timestamp": 1900000000,
      "image_url": "https://example.com/logo.png",
      "thumbnail_url": "https://example.com/still.jpg",
      "payload": "{\"v\":1,\"id\":\"r1a2b3c4d\"}"
    }
  ]
}
```

- `app_id` is your own app ID, in the file and in every record. Records for another ID are dropped.
- `duration` and `playback` are seconds; `timestamp` is Unix seconds of the last activity. Newest first.
- `image_url` is drawn whole on the card (a logo or poster). `thumbnail_url` fills the card (a still).
  Use HTTPS URLs without credentials or tokens.
- Pictures may also be embedded: `image_url`, `thumbnail_url` and `background_url` accept
  `data:image/jpeg;base64,...` (also `png`, `webp`) up to 60,000 characters each, for example a frame the app
  saved when playback stopped. Keep each one small (a 224x126 JPEG is about 6 KB) so the file stays under 1 MB.
- `subtitle` (optional, up to 120 characters) is shown under the title, after "S1 E2" when there is one. Use it
  for things like the channel and when it aired or was watched.
- `payload` is opaque to the launcher (up to 16,000 characters). Do not put secrets in this file: other apps
  on the TV can read shared Documents.

## 3. Open the item

When a card is chosen the launcher starts your app with the `view` app-control operation and one data entry
named `PAYLOAD` whose value is `{"values": "<your payload string>"}`. Read it from
`getRequestedAppControl()` on launch and on the `appcontrol` event, and open that item.

## Removing a card

Holding OK on a card offers "Remove from Continue Watching". The launcher then hides that card until the app
reports a newer `timestamp` for the same `content_id`, so watching it again brings it back. The app's own data
is not touched; an app that wants to forget the item can simply drop it from its file.

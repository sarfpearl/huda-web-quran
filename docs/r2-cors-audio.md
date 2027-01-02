# R2 CORS rule for saved audio (REQ-006, D1): APPLIED 2026-12-13

Status: **applied 2026-12-13** by the owner in the Cloudflare dashboard and verified with curl (www origin: 206 + `access-control-allow-origin` + `Content-Range` exposed; example.com: no allow-origin). `R2_CORS = true` in `public/sw.js`, so meaning audio, preludes and CBR streams on `media.hudaguidance.com` are now saved on the device like everyayah.com and mp3quran.net recitation. If the rule is ever removed, set `R2_CORS = false` first (R2 audio then streams from the network as before).

## The rule (read-only, narrow)
Cloudflare dashboard → R2 → the media bucket (served at `media.hudaguidance.com`) → Settings → CORS Policy → Add/Edit, paste:

```json
[
  {
    "AllowedOrigins": [
      "https://www.hudaguidance.com",
      "https://hudaguidance.com"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["Range"],
    "ExposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges", "Content-Type", "ETag"],
    "MaxAgeSeconds": 86400
  }
]
```

- No write methods, no wildcard origin. Add the exact Vercel preview origin only for a QA run, then remove it.
- `Content-Range` must be exposed: without it the service worker cannot tell which bytes it got (everyayah.com and quranicaudio.com have this gap: for them the worker learns each file's size once with a HEAD request and places the pieces by the asked byte; with the header exposed, R2 needs no extra request).
- Free; undone by deleting the rule.

## Verify (after applying)
```bash
curl -sI -H "Origin: https://www.hudaguidance.com" -H "Range: bytes=0-1" \
  "https://media.hudaguidance.com/<any meaning mp3 path>" | grep -iE "^(HTTP|access-control|content-range)"
```
Expect `206`, `access-control-allow-origin: https://www.hudaguidance.com`, `access-control-expose-headers` listing `Content-Range`, and `content-range: bytes 0-1/<size>`.
A disallowed origin (`-H "Origin: https://example.com"`) must get no `access-control-allow-origin`.
Cloudflare's edge may still hold an older copy without the header: purge one test file (or wait) before judging.

## Done (2026-12-13)
`R2_CORS = true` in `public/sw.js`; tests in `tests/sw/audio-cache.test.mjs` updated. QA still re-runs the iPhone lock-screen Juz check (Juz prelude clips now load as blobs, like everyayah).

## Default state (opt-in per device)
Audio saving is **off** for everyone unless switched on per device (tap the faint `HuDa` footer in Settings 7 times, which registers `/sw.js?audio=1`). To enable saving for all devices, set `AUDIO_FOR_ALL = true` in `public/sw.js` (with `AUDIO_CACHE = true`).

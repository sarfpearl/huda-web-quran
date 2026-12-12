# R2 CORS rule for saved audio (REQ-006, D1): proposed, NOT applied

Status: waiting for owner OK. Nothing was changed in Cloudflare/R2. Until this is applied and verified, `R2_CORS = false` in `public/sw.js`: meaning audio, preludes and CBR streams on `media.hudaguidance.com` keep streaming from the network exactly as today (not saved on the device). everyayah.com and mp3quran.net recitation is saved already.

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
- `Content-Range` must be exposed: without it the service worker cannot tell which bytes it got (everyayah.com has this gap, so the worker fetches its files whole once, without Range, and slices every range from that copy; R2 would otherwise need the same, slower path).
- Free; undone by deleting the rule.

## Verify (after applying)
```bash
curl -sI -H "Origin: https://www.hudaguidance.com" -H "Range: bytes=0-1" \
  "https://media.hudaguidance.com/<any meaning mp3 path>" | grep -iE "^(HTTP|access-control|content-range)"
```
Expect `206`, `access-control-allow-origin: https://www.hudaguidance.com`, `access-control-expose-headers` listing `Content-Range`, and `content-range: bytes 0-1/<size>`.
A disallowed origin (`-H "Origin: https://example.com"`) must get no `access-control-allow-origin`.
Cloudflare's edge may still hold an older copy without the header: purge one test file (or wait) before judging.

## Then (a one-line change)
Set `const R2_CORS = true;` in `public/sw.js`, flip the `R2_CORS === false` assertions in `tests/sw/audio-cache.test.mjs`, and QA re-runs the iPhone lock-screen Juz check (Juz prelude clips then load as blobs, like everyayah).

# ADR 0001: Audio range cache in the service worker

Status: Accepted (REQ-006), 2026-12-13. Owner approved the ADR and the R2 CORS rule.

## Context
Users on mobile data pay again for every replay. Surah audio is one long MP3 streamed with Range requests; Juz audio is per-ayah clips. The service worker (public/sw.js) has never touched audio. R2 (media.hudaguidance.com) sends no CORS header, so its responses cannot be read or stored by a service worker.

## Decision
- public/sw.js answers audio requests to an allow-list of CORS hosts: from cache when it has the bytes, otherwise it fetches a 1 MiB segment (or the whole file if <= 8 MB), streams it to the player and stores it only when complete. 150 MB limit, least recently used removed first, the 3 most recently requested files never removed.
- A read-only CORS rule (GET/HEAD, Range, exact HuDa origins) is added to the R2 bucket so meaning audio, preludes and CBR streams can be cached.
- AudioPlayerContext (iOS background-audio hold, single timeline) is not changed.

## Consequences
- The SW becomes part of the media path on iPhone; exact 206 headers are required. Kill switch: `AUDIO_CACHE = false` in sw.js restores the old path in one deploy. `R2_CORS = false` excludes R2.
- The R2 CORS rule can be deleted at any time; nothing else depends on it except caching (and Juz prelude blobs, which then stream as today).
- Rejected: whole-file-only cache (does not help Surah streams), /media-cors proxy (Vercel bandwidth, known range-cache poisoning), Workbox / IndexedDB (new dependency or more code).

# Step: 480p background clips for ALL Surahs on phones (app code, local only)

Do NOT commit, push, deploy, upload or delete anything. Do not touch `.claude/worktrees/`, `media-staging/`, `tsconfig.json`,
`scripts/tools/upload-to-r2.mjs`. The uncommitted work in `src/lib/data/video480.ts`, `src/lib/clipCache.ts` and
`src/components/home/SurahCinematicBackground.tsx` is wanted: build on it, never revert it. Read those three files first, plus
`src/lib/data/videoManifest.ts` (top and bottom), `src/lib/data/videoVersions.ts` (`clipUrl`) and `src/components/home/JuzCinematicBackground.tsx`.

Now all 902 live clips have a 480p copy in `media-staging/videos-480/<path without /videos/>`; the app lists only 5.

## Changes
1. `scripts/tools/video-480-list.mjs` (new, Node 22, no packages): reads the paths in `src/lib/data/videoManifest.ts`, checks which have
   no file (or an empty one) at `media-staging/videos-480/…`, and writes the generated file `src/lib/data/video480Missing.ts`:
   `export const NO_480: ReadonlySet<string> = new Set<string>([...]);` (sorted, with a GENERATED header like videoManifest.ts).
   Print `n of m clips have a 480p copy`. We ship the short exception list, not 902 paths twice, to keep the bundle small. Run it.
2. `src/lib/data/video480.ts`: a clip has a 480p copy when `hasVideo(path)` and not in `NO_480`; drop the hand list. The `?v=` of the 480p
   URL must be the source URL's own `v` (default 1), so a replaced clip also gets a new 480p URL. Correct the comment: the originals are mostly 1080p
   and the copies are ~84% smaller in total. Keep the function name and env var.
3. Move `useClipSrc` out of SurahCinematicBackground.tsx into `src/lib/useClipSrc.ts` ("use client") and make it return
   `{ src: string | undefined, onError: () => void }`:
   - `onError`: if the 480p file or its blob failed, switch this slot to the ORIGINAL clip url (once; an error of the original does nothing).
   - The effect cleanup revokes the blob AND clears `ready`. Today stepping A → B → A quickly can return A's already revoked blob URL.
   - Not a phone, or no 480p copy: the original URL, as now.
4. `SurahCinematicBackground.tsx`: use the hook in both slots and pass `onError`. Render each `<video>` only when its slot has a src AND the hook returned a
   playable src. Reason: while a 480p file downloads, a `<video>` whose src was removed keeps the OLD clip's frame and readyState >= 3, so the
   "catch up from readyState" effect marks the slot loaded and flips to the wrong picture. Add the two playable srcs to that effect's deps.
   Change nothing else in the crossfade logic.
5. `JuzCinematicBackground.tsx`: use the same hook; its `setHasError(true)` must happen only when the original also fails.
6. `clipCache.ts`: `MAX_BYTES` 60 → 200 MB (Al-Baqarah alone is 52 MB; clips already downloaded must stay on the phone). Keep oldest-first trimming. Update comments.

## Check
Run `node scripts/tools/video-480-list.mjs`, then `npm run lint`. (`npm run build` is NOT needed.) Skip a command that is denied and say so.
In the final answer list: files changed, commands run with results, anything denied or not checked.

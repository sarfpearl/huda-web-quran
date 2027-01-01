import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const MANIFEST_PATH = '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-media/3-working/videos-480-src/manifest.tsv';
const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const STAGING_DIR = path.join(REPO_ROOT, 'media-staging');
const OUT_ROOT = path.join(STAGING_DIR, 'videos-480');
const REPORT_JSON_PATH = path.join(STAGING_DIR, 'videos-480-report.json');
const REPORT_MD_PATH = path.join(STAGING_DIR, 'videos-480-report.md');

const TARGET_WIDTH = 854;
const TARGET_RATIO = 16 / 9;
const RATIO_TOLERANCE = 0.01;
const DUR_TOLERANCE = 0.1;
const FPS_TOLERANCE = 0.01;
const EXPECTED_TOTAL = 902;

function parseFraction(rateStr) {
  if (!rateStr || typeof rateStr !== 'string') return null;
  const parts = rateStr.split('/');
  if (parts.length === 2) {
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
      return num / den;
    }
    return null;
  }
  const value = Number(rateStr);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function getEffectiveSize(videoStream) {
  const rawW = Number(videoStream.width) || 0;
  const rawH = Number(videoStream.height) || 0;
  let rotation = 0;

  if (videoStream.tags && videoStream.tags.rotate !== undefined) {
    const parsed = Number(videoStream.tags.rotate);
    if (Number.isFinite(parsed)) rotation = parsed;
  }
  if (Array.isArray(videoStream.side_data_list)) {
    for (const sd of videoStream.side_data_list) {
      if (sd && typeof sd.rotation === 'number' && Number.isFinite(sd.rotation)) {
        rotation = sd.rotation;
      }
    }
  }

  const normRot = Math.abs(Math.round(rotation)) % 180;
  if (normRot === 90) {
    return { width: rawH, height: rawW, rotation };
  }
  return { width: rawW, height: rawH, rotation };
}

function probeFile(filePath) {
  const res = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', filePath],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
  );

  if (res.error) {
    return { ok: false, error: `ffprobe spawn error: ${res.error.message}` };
  }
  if (res.status !== 0) {
    const msg = (res.stderr || '').trim().slice(0, 300) || `exit ${res.status}`;
    return { ok: false, error: `ffprobe failed: ${msg}` };
  }

  let data;
  try {
    data = JSON.parse(res.stdout);
  } catch (err) {
    return { ok: false, error: `ffprobe JSON parse error: ${err.message}` };
  }

  const streams = Array.isArray(data.streams) ? data.streams : [];
  const videoStream =
    streams.find((s) => s.codec_type === 'video' && (!s.disposition || s.disposition.attached_pic !== 1)) ||
    streams.find((s) => s.codec_type === 'video');

  if (!videoStream) {
    return { ok: false, error: 'no video stream found' };
  }

  const audioStreams = streams.filter((s) => s.codec_type === 'audio');
  const vDur = Number(videoStream.duration);
  const fDur = data.format ? Number(data.format.duration) : NaN;
  const duration = Number.isFinite(vDur) && vDur > 0 ? vDur : Number.isFinite(fDur) && fDur > 0 ? fDur : null;

  if (duration === null) {
    return { ok: false, error: 'missing duration' };
  }

  const { width, height, rotation } = getEffectiveSize(videoStream);
  const rFrameRate = videoStream.r_frame_rate || '';
  const avgFrameRate = videoStream.avg_frame_rate || '';
  const fps = parseFraction(rFrameRate) ?? parseFraction(avgFrameRate);

  return {
    ok: true,
    codec: videoStream.codec_name || '',
    pixFmt: videoStream.pix_fmt || '',
    width,
    height,
    rotation,
    fps,
    rFrameRate,
    avgFrameRate,
    duration,
    audioCount: audioStreams.length,
  };
}

function checkOutput(srcInfo, outInfo) {
  const issues = [];
  if (outInfo.codec !== 'h264') {
    issues.push(`codec=${outInfo.codec} (expected h264)`);
  }
  if (outInfo.width !== TARGET_WIDTH) {
    issues.push(`width=${outInfo.width} (expected ${TARGET_WIDTH})`);
  }
  if (outInfo.pixFmt !== 'yuv420p') {
    issues.push(`pix_fmt=${outInfo.pixFmt} (expected yuv420p)`);
  }
  if (outInfo.audioCount > 0) {
    issues.push(`audioStreams=${outInfo.audioCount} (expected 0)`);
  }
  if (srcInfo.fps === null || outInfo.fps === null) {
    issues.push(`fps missing (src=${srcInfo.rFrameRate}, out=${outInfo.rFrameRate})`);
  } else if (Math.abs(outInfo.fps - srcInfo.fps) > FPS_TOLERANCE) {
    issues.push(`fps=${outInfo.fps.toFixed(3)} (${outInfo.rFrameRate}) != src ${srcInfo.fps.toFixed(3)} (${srcInfo.rFrameRate})`);
  }
  const durDiff = Math.abs(outInfo.duration - srcInfo.duration);
  if (durDiff > DUR_TOLERANCE) {
    issues.push(`durDiff=${durDiff.toFixed(3)}s (src=${srcInfo.duration.toFixed(3)}s, out=${outInfo.duration.toFixed(3)}s)`);
  }
  return issues;
}

function formatGB(bytes) {
  return (bytes / (1024 * 1024 * 1024)).toFixed(3);
}

function formatMB(bytes) {
  return (bytes / (1024 * 1024)).toFixed(2);
}

function roundNum(val, decimals) {
  if (val === null || val === undefined || !Number.isFinite(val)) return null;
  const f = 10 ** decimals;
  return Math.round(val * f) / f;
}

function getFolderKey(outPath) {
  const rel = path.relative(OUT_ROOT, outPath);
  const dir = path.dirname(rel);
  return dir === '.' ? '.' : dir.split(path.sep).join('/');
}

function buildReports(clips, totalLines, exceptions, startedAtMs) {
  const passedClips = clips.filter((c) => c.status === 'PASS' || c.status === 'SKIP');
  const encodedClips = clips.filter((c) => c.status === 'PASS');
  const skippedClips = clips.filter((c) => c.status === 'SKIP');
  const failedClips = clips.filter((c) => c.status === 'FAIL');

  const totalSrcBytes = clips.reduce((acc, c) => acc + (c.srcBytes || 0), 0);
  const totalOutBytes = clips.reduce((acc, c) => acc + (c.outBytes || 0), 0);
  const savedPct = totalSrcBytes > 0 ? ((totalSrcBytes - totalOutBytes) / totalSrcBytes) * 100 : 0;

  const allPassed = passedClips.length === totalLines && failedClips.length === 0 && totalLines === EXPECTED_TOTAL;
  const resultWord = allPassed ? 'PASS' : 'FAIL';

  const summary = {
    generatedAt: new Date().toISOString(),
    elapsedSec: roundNum((Date.now() - startedAtMs) / 1000, 1),
    manifestPath: MANIFEST_PATH,
    expectedTotal: EXPECTED_TOTAL,
    total: totalLines,
    processed: clips.length,
    passed: passedClips.length,
    encoded: encodedClips.length,
    skipped: skippedClips.length,
    failed: failedClips.length,
    totalSrcBytes,
    totalOutBytes,
    totalSrcGB: Number(formatGB(totalSrcBytes)),
    totalOutGB: Number(formatGB(totalOutBytes)),
    savedPct: roundNum(savedPct, 2),
    result: resultWord,
    exceptions,
    clips,
  };

  const folderMap = new Map();
  for (const clip of clips) {
    const folder = getFolderKey(clip.out);
    if (!folderMap.has(folder)) {
      folderMap.set(folder, {
        folder,
        total: 0,
        pass: 0,
        skip: 0,
        fail: 0,
        srcBytes: 0,
        outBytes: 0,
      });
    }
    const row = folderMap.get(folder);
    row.total += 1;
    if (clip.status === 'PASS') row.pass += 1;
    else if (clip.status === 'SKIP') row.skip += 1;
    else row.fail += 1;
    row.srcBytes += clip.srcBytes || 0;
    row.outBytes += clip.outBytes || 0;
  }

  const folderRows = Array.from(folderMap.values()).sort((a, b) => a.folder.localeCompare(b.folder));

  const lines = [];
  lines.push(
    `RESULT: ${resultWord} ${passedClips.length}/${totalLines} | source ${formatGB(totalSrcBytes)} GB | 480p ${formatGB(totalOutBytes)} GB | saved ${savedPct.toFixed(1)}% | encoded ${encodedClips.length} | skipped ${skippedClips.length} | failed ${failedClips.length}`
  );
  lines.push('');
  lines.push(`Generated: ${summary.generatedAt}`);
  lines.push(`Elapsed: ${summary.elapsedSec} s`);
  lines.push(`Manifest: \`${MANIFEST_PATH}\``);
  lines.push('');
  lines.push('## Per-folder summary');
  lines.push('');
  lines.push('| Folder | Clips | Encoded | Skipped | Failed | Source MB | 480p MB | Saved % |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const r of folderRows) {
    const pct = r.srcBytes > 0 ? ((r.srcBytes - r.outBytes) / r.srcBytes) * 100 : 0;
    lines.push(
      `| \`${r.folder}\` | ${r.total} | ${r.pass} | ${r.skip} | ${r.fail} | ${formatMB(r.srcBytes)} | ${formatMB(r.outBytes)} | ${pct.toFixed(1)}% |`
    );
  }

  lines.push('');
  lines.push('## Failures');
  lines.push('');
  if (failedClips.length === 0) {
    lines.push('None.');
  } else {
    for (const c of failedClips) {
      lines.push(`- \`${c.out}\`: ${c.error || 'unknown error'} (src: \`${c.src}\`)`);
    }
  }

  lines.push('');
  lines.push('## Exceptions');
  lines.push('');
  if (exceptions.length === 0) {
    lines.push('None.');
  } else {
    for (const ex of exceptions) {
      lines.push(`- \`${ex.out}\`: ${ex.note}`);
    }
  }

  lines.push('');

  fs.mkdirSync(STAGING_DIR, { recursive: true });
  fs.writeFileSync(REPORT_JSON_PATH, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
  fs.writeFileSync(REPORT_MD_PATH, lines.join('\n'), 'utf8');
  return summary;
}

function main() {
  const startedAtMs = Date.now();
  const raw = fs.readFileSync(MANIFEST_PATH, 'utf8');
  const entries = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line, idx) => {
      const parts = line.split('\t');
      if (parts.length < 3) {
        throw new Error(`Invalid manifest line ${idx + 1}: expected 3 tab-separated columns`);
      }
      return {
        src: parts[0],
        out: parts[1],
        manifestBytes: Number(parts[2]),
      };
    });

  const total = entries.length;
  console.log(`[make-480] Loaded ${total} entries from ${MANIFEST_PATH}`);
  if (total !== EXPECTED_TOTAL) {
    console.log(`[make-480] WARNING: expected ${EXPECTED_TOTAL} entries, got ${total}`);
  }

  const clips = [];
  const exceptions = [];

  for (let i = 0; i < total; i += 1) {
    const entry = entries[i];
    const { src, out, manifestBytes } = entry;
    const label = `[${i + 1}/${total}]`;
    const shortOut = path.relative(OUT_ROOT, out);

    // Safety check: only write inside media-staging/videos-480/
    const resolvedOut = path.resolve(out);
    if (!resolvedOut.startsWith(`${OUT_ROOT}${path.sep}`)) {
      const errMsg = `refusing to write outside ${OUT_ROOT}: ${resolvedOut}`;
      console.log(`${label} FAIL ${shortOut} — ${errMsg}`);
      clips.push({
        src,
        out,
        srcBytes: Number.isFinite(manifestBytes) ? manifestBytes : 0,
        outBytes: 0,
        srcDur: null,
        outDur: null,
        w: null,
        h: null,
        fps: null,
        status: 'FAIL',
        error: errMsg,
      });
      continue;
    }

    let srcBytes = Number.isFinite(manifestBytes) ? manifestBytes : 0;
    if (!fs.existsSync(src)) {
      console.log(`${label} FAIL ${shortOut} — source missing`);
      clips.push({
        src,
        out,
        srcBytes,
        outBytes: 0,
        srcDur: null,
        outDur: null,
        w: null,
        h: null,
        fps: null,
        status: 'FAIL',
        error: 'source file does not exist',
      });
      continue;
    }

    const srcStat = fs.statSync(src);
    if (srcStat.size !== srcBytes) {
      exceptions.push({
        out: shortOut,
        note: `source size ${srcStat.size} bytes differs from manifest ${srcBytes} bytes`,
      });
      srcBytes = srcStat.size;
    }

    const srcInfo = probeFile(src);
    if (!srcInfo.ok) {
      console.log(`${label} FAIL ${shortOut} — source probe: ${srcInfo.error}`);
      clips.push({
        src,
        out,
        srcBytes,
        outBytes: 0,
        srcDur: null,
        outDur: null,
        w: null,
        h: null,
        fps: null,
        status: 'FAIL',
        error: `source probe failed: ${srcInfo.error}`,
      });
      continue;
    }

    const ratio = srcInfo.height > 0 ? srcInfo.width / srcInfo.height : TARGET_RATIO;
    const ratioDiff = Math.abs(ratio - TARGET_RATIO) / TARGET_RATIO;
    const isNon16x9 = ratioDiff > RATIO_TOLERANCE;
    const scaleFilter = isNon16x9 ? 'scale=854:-2' : 'scale=854:480';

    if (isNon16x9) {
      exceptions.push({
        out: shortOut,
        note: `non-16:9 source (${srcInfo.width}x${srcInfo.height}, ratio ${ratio.toFixed(4)}, diff ${(ratioDiff * 100).toFixed(2)}%) — used -vf ${scaleFilter}`,
      });
    }
    if (srcInfo.rotation !== 0) {
      exceptions.push({
        out: shortOut,
        note: `source rotation metadata=${srcInfo.rotation} deg (effective ${srcInfo.width}x${srcInfo.height})`,
      });
    }

    // Step 1: resume / skip if output already exists and is valid video within 0.1s
    if (fs.existsSync(out)) {
      const existingInfo = probeFile(out);
      if (existingInfo.ok && Math.abs(existingInfo.duration - srcInfo.duration) <= DUR_TOLERANCE) {
        const outBytes = fs.statSync(out).size;
        const issues = checkOutput(srcInfo, existingInfo);
        if (issues.length === 0) {
          console.log(`${label} SKIP ${shortOut} (${formatMB(outBytes)} MB, ${existingInfo.width}x${existingInfo.height}, ${existingInfo.duration.toFixed(2)}s)`);
          clips.push({
            src,
            out,
            srcBytes,
            outBytes,
            srcDur: roundNum(srcInfo.duration, 3),
            outDur: roundNum(existingInfo.duration, 3),
            w: existingInfo.width,
            h: existingInfo.height,
            fps: roundNum(existingInfo.fps, 3),
            status: 'SKIP',
            error: null,
          });
        } else {
          const errMsg = `skipped existing output failed checks: ${issues.join('; ')}`;
          console.log(`${label} FAIL ${shortOut} — ${errMsg}`);
          clips.push({
            src,
            out,
            srcBytes,
            outBytes,
            srcDur: roundNum(srcInfo.duration, 3),
            outDur: roundNum(existingInfo.duration, 3),
            w: existingInfo.width,
            h: existingInfo.height,
            fps: roundNum(existingInfo.fps, 3),
            status: 'FAIL',
            error: errMsg,
          });
        }
        if ((i + 1) % 25 === 0) {
          buildReports(clips, total, exceptions, startedAtMs);
        }
        continue;
      }
      exceptions.push({
        out: shortOut,
        note: `existing output invalid or duration mismatch (${existingInfo.ok ? `${existingInfo.duration.toFixed(3)}s vs ${srcInfo.duration.toFixed(3)}s` : existingInfo.error}) — re-encoding`,
      });
    }

    // Step 2: create output dir, encode to .part.mp4, rename on success
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const partOut = `${out}.part.mp4`;

    const encodeRes = spawnSync(
      'nice',
      [
        '-n',
        '15',
        'ffmpeg',
        '-nostdin',
        '-v',
        'error',
        '-y',
        '-i',
        src,
        '-an',
        '-vf',
        scaleFilter,
        '-c:v',
        'libx264',
        '-crf',
        '30',
        '-preset',
        'medium',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        partOut,
      ],
      { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
    );

    if (encodeRes.error || encodeRes.status !== 0) {
      const msg = encodeRes.error
        ? encodeRes.error.message
        : (encodeRes.stderr || '').trim().slice(0, 400) || `ffmpeg exit ${encodeRes.status}`;
      console.log(`${label} FAIL ${shortOut} — encode error: ${msg}`);
      clips.push({
        src,
        out,
        srcBytes,
        outBytes: 0,
        srcDur: roundNum(srcInfo.duration, 3),
        outDur: null,
        w: null,
        h: null,
        fps: null,
        status: 'FAIL',
        error: `ffmpeg failed: ${msg}`,
      });
      if ((i + 1) % 25 === 0) {
        buildReports(clips, total, exceptions, startedAtMs);
      }
      continue;
    }

    if (!fs.existsSync(partOut) || fs.statSync(partOut).size === 0) {
      console.log(`${label} FAIL ${shortOut} — empty output part file`);
      clips.push({
        src,
        out,
        srcBytes,
        outBytes: 0,
        srcDur: roundNum(srcInfo.duration, 3),
        outDur: null,
        w: null,
        h: null,
        fps: null,
        status: 'FAIL',
        error: 'ffmpeg produced empty or missing part file',
      });
      continue;
    }

    fs.renameSync(partOut, out);
    const outBytes = fs.statSync(out).size;

    // Step 3: verify encoded output with ffprobe
    const outInfo = probeFile(out);
    if (!outInfo.ok) {
      console.log(`${label} FAIL ${shortOut} — output probe: ${outInfo.error}`);
      clips.push({
        src,
        out,
        srcBytes,
        outBytes,
        srcDur: roundNum(srcInfo.duration, 3),
        outDur: null,
        w: null,
        h: null,
        fps: null,
        status: 'FAIL',
        error: `output probe failed: ${outInfo.error}`,
      });
    } else {
      const issues = checkOutput(srcInfo, outInfo);
      if (issues.length === 0) {
        const pct = srcBytes > 0 ? ((srcBytes - outBytes) / srcBytes) * 100 : 0;
        console.log(
          `${label} PASS ${shortOut} (${formatMB(srcBytes)} -> ${formatMB(outBytes)} MB, -${pct.toFixed(0)}%, ${outInfo.width}x${outInfo.height}${isNon16x9 ? ' non-16:9' : ''})`
        );
        clips.push({
          src,
          out,
          srcBytes,
          outBytes,
          srcDur: roundNum(srcInfo.duration, 3),
          outDur: roundNum(outInfo.duration, 3),
          w: outInfo.width,
          h: outInfo.height,
          fps: roundNum(outInfo.fps, 3),
          status: 'PASS',
          error: null,
        });
      } else {
        const errMsg = `verification failed: ${issues.join('; ')}`;
        console.log(`${label} FAIL ${shortOut} — ${errMsg}`);
        clips.push({
          src,
          out,
          srcBytes,
          outBytes,
          srcDur: roundNum(srcInfo.duration, 3),
          outDur: roundNum(outInfo.duration, 3),
          w: outInfo.width,
          h: outInfo.height,
          fps: roundNum(outInfo.fps, 3),
          status: 'FAIL',
          error: errMsg,
        });
      }
    }

    if ((i + 1) % 25 === 0) {
      buildReports(clips, total, exceptions, startedAtMs);
    }
  }

  const summary = buildReports(clips, total, exceptions, startedAtMs);
  console.log(
    `[make-480] DONE: ${summary.result} ${summary.passed}/${summary.total} (encoded=${summary.encoded}, skipped=${summary.skipped}, failed=${summary.failed}) | ${summary.totalSrcGB} GB -> ${summary.totalOutGB} GB (saved ${summary.savedPct}%) in ${summary.elapsedSec}s`
  );
  console.log(`[make-480] JSON report: ${REPORT_JSON_PATH}`);
  console.log(`[make-480] MD report:   ${REPORT_MD_PATH}`);

  if (summary.result !== 'PASS') {
    process.exitCode = 1;
  }
}

main();

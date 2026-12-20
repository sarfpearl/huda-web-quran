// Renders HuDa intro video v4 from Node (replacement for render.sh without bash).
// usage: node render.mjs
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

const ENG = '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels';
const D = '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-web-quran/office/grow/2026-12-14-launch/video/work/reel';
const FRAMES_OUT = path.join(D, 'frames-out');
const AUDIO = path.join(D, 'audio.wav');
const OUT_MP4 = path.join(D, 'intro-9x16.mp4');
const EXPORT_DIR = '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-web-quran/office/grow/2026-12-14-launch/video/export/v4';
const EXPORT_MP4 = path.join(EXPORT_DIR, 'intro-9x16.mp4');
const CAPTURE = path.join(ENG, '.engine/scripts/capture.mjs');

const env = {
  ...process.env,
  NODE_GLOBAL: '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels/.node',
  REEL_TABS: process.env.REEL_TABS || '4',
  REEL_CHROME: '/Users/pearl-9744/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell',
};

function run(cmd, args, opts = {}) {
  console.log('RUN:', cmd, args.join(' '));
  const res = spawnSync(cmd, args, { stdio: 'inherit', env, ...opts });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`${cmd} exited with status ${res.status}`);
  }
}

// 1. Clean & recreate D/frames-out only
fs.rmSync(FRAMES_OUT, { recursive: true, force: true });
fs.mkdirSync(FRAMES_OUT, { recursive: true });

// 2. Capture frames with barakahraaz engine
run('node', [CAPTURE, D, 'frames', FRAMES_OUT]);

// 3. Encode MP4
run('ffmpeg', [
  '-loglevel', 'error', '-y',
  '-framerate', '30',
  '-i', path.join(FRAMES_OUT, '%05d.jpg'),
  '-i', AUDIO,
  '-c:v', 'libx264',
  '-preset', 'medium',
  '-crf', '18',
  '-pix_fmt', 'yuv420p',
  '-c:a', 'aac',
  '-b:a', '192k',
  '-shortest',
  '-movflags', '+faststart',
  OUT_MP4,
]);

// 4. Copy to export/v4/intro-9x16.mp4
fs.mkdirSync(EXPORT_DIR, { recursive: true });
fs.copyFileSync(OUT_MP4, EXPORT_MP4);

const stat = fs.statSync(EXPORT_MP4);
const probe = spawnSync('ffprobe', [
  '-v', 'error',
  '-select_streams', 'v:0',
  '-show_entries', 'stream=width,height,r_frame_rate',
  '-show_entries', 'format=duration',
  '-of', 'json',
  EXPORT_MP4,
], { encoding: 'utf8', env });

if (probe.status !== 0) {
  throw new Error(`ffprobe exited with status ${probe.status}: ${probe.stderr}`);
}
const info = JSON.parse(probe.stdout);
const stream = info.streams?.[0] || {};
console.log('DONE:', EXPORT_MP4);
console.log('SIZE:', stat.size, 'bytes', `(${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
console.log('DURATION:', info.format?.duration, 's');
console.log('RESOLUTION:', `${stream.width}x${stream.height}`);
console.log('FPS:', stream.r_frame_rate);

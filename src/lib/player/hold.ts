/**
 * Hold WAV generator for iPhone / iPad audio session keep-alive.
 * Built as a 300 s PCM file so it rarely loops while listening.
 */

/**
 * Build a 16-bit mono PCM WAV buffer: all 0 except value 1 on every 3rd sample
 * so the signal is inaudible yet not digital silence.
 */
export function makeHoldWav(seconds: number, rate = 8000): ArrayBuffer {
  const sampleCount = Math.max(1, Math.floor(seconds * rate));
  const dataSize = sampleCount * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, "data");
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < sampleCount; i++) {
    view.setInt16(44 + i * 2, i % 3 === 0 ? 1 : 0, true);
  }
  return buf;
}

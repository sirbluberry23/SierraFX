import {render as classic} from './classic.mjs';
import {render as current} from './v3.mjs';

// A clip stores the renderer that produced it. Unversioned files are historical.
// A new motion is unambiguous even for a hand-built patch lacking a version.
export function usesV3(patch) {
  return patch?.engine === 3 || patch?.layers?.some?.(l =>
    l?.motion === 'tone' || l?.motion === 'water' || l?.motion === 'wind') === true;
}
function renderer(patch) { return usesV3(patch) ? current : classic; }
export function render(patch, macros = {}, seed = 1, rate = 44100) {
  return renderer(patch)(patch,macros,seed,rate);
}

/** Standard RIFF/WAVE, mono linear PCM, little-endian signed 16-bit samples. */
export function encodeWav(samples, rate = 44100) {
  if (!samples || !Number.isSafeInteger(samples.length) || samples.length < 0 ||
      samples.length > 2147483629 || !Number.isInteger(rate) || rate < 1 || rate > 2147483647) {
    throw new RangeError('Invalid WAV length or sample rate.');
  }
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  function tag(offset, text) {
    for (let i = 0; i < text.length; ++i) bytes[offset + i] = text.charCodeAt(i);
  }
  tag(0, 'RIFF');
  view.setUint32(4, bytes.length - 8, true);
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const x = Number.isFinite(samples[i]) ? Math.max(-1, Math.min(1, samples[i])) : 0;
    view.setInt16(44 + 2 * i, Math.round(x * (x < 0 ? 32768 : 32767)), true);
  }
  return bytes;
}

/** Paste the returned code directly into a web page or browser console.
 * Call playFoley(audioContext) from a user gesture, optionally passing a seed.
 */
export function standalone(patch, macros = {}, seed = 1) {
  const json = value => JSON.stringify(value).replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return [
    '// SierraFX • Self-contained sound effect. No downloads or dependencies.',
    '// From a click handler: const source = playFoley(audioContext);',
    'function playFoley(context, seed = ' + (seed | 0) + ') {',
    '  const patch = ' + json(patch) + ';',
    '  const macros = ' + json(macros) + ';',
    '  const synth = ' + renderer(patch).toString() + ';',
    '  const samples = synth(patch, macros, seed, 44100);',
    '  const buffer = context.createBuffer(1, samples.length, 44100);',
    '  buffer.getChannelData(0).set(samples);',
    '  const source = context.createBufferSource();',
    '  source.buffer = buffer;',
    '  source.connect(context.destination);',
    '  source.start();',
    '  return source;',
    '}'
  ].join('\n');
}

// node --test engine.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { render, encodeWav, standalone } from '../public/modules/engine.mjs';
import { latch, airlock } from '../public/modules/factory.mjs';

function rms(samples) {
  return Math.sqrt(samples.reduce((s, v) => s + v * v, 0) / samples.length);
}
function peak(samples) {
  return samples.reduce((s, v) => Math.max(s, Math.abs(v)), 0);
}
function crossings(samples) {
  let count = 0;
  for (let i = 1; i < samples.length; i++) {
    if (samples[i - 1] < 0 && samples[i] >= 0) count++;
  }
  return count;
}
const dry = layer => ({ name: 'One shot', room: 0, drive: 0.25, duration: 0.64, layers: [layer] });
const neutral = { hardness: 0.5, space: 0.5, tightness: 0.5 };
const base = {
  label: 'Transient', kind: 'modal', material: 'metal', start: 0,
  gain: 0.65, attack: 0.0006, decay: 0.23, frequency: 870, endFrequency: 845,
  texture: 0.33, q: 3
};
const examples = {
  glass: dry({ ...base, material: 'glass', frequency: 2010, endFrequency: 1990, q: 7, decay: 0.49 }),
  wood: dry({ ...base, material: 'wood', frequency: 310, endFrequency: 284, decay: 0.16 }),
  click: dry({ ...base, kind: 'fm', material: 'sine', frequency: 2260, endFrequency: 640, decay: 0.034, texture: 0.2 }),
  step: {
    name: 'Footstep', duration: 0.63, room: 0.12, drive: 0.25,
    layers: [
      { ...base, material: 'stone', frequency: 179, endFrequency: 129, decay: 0.175 },
      { ...base, kind: 'noise', material: 'brown', frequency: 385, endFrequency: 137, texture: 0.72, start: 0.004 },
      { ...base, kind: 'noise', material: 'pink', start: 0.12, gain: 0.38, attack: 0.022, texture: 0.95 }
    ]
  }
};

test('sample count, level, finite values, smooth endpoints and neutral macros', () => {
  for (const p of [latch, airlock, ...Object.values(examples)]) {
    const result = render(p);
    assert.ok(result instanceof Float32Array);
    assert.equal(result.length, Math.round(p.duration * 44100));
    assert.ok(result.every(Number.isFinite));
    assert.ok(peak(result) > 0.10 && peak(result) <= 0.921);
    assert.ok(rms(result) > 0.005 && rms(result) < 0.43);
    assert.equal(Math.abs(result[0]), 0);
    assert.equal(Math.abs(result.at(-1)), 0);
    assert.deepEqual(render(p, neutral), result);
  }
});

test('seed repeatability, audible variation and pure input handling', () => {
  const patch = structuredClone(latch);
  const before = structuredClone(patch);
  const samples = render(patch, {}, 321);
  assert.deepEqual(render(patch, {}, 321), samples);
  const changed = render(patch, {}, 322);
  assert.ok(rms(changed.map((x, i) => x - samples[i])) > 0.04);
  assert.ok(Math.abs(20 * Math.log10(rms(samples) / rms(changed))) < 5);
  assert.deepEqual(patch, before);
  assert.deepEqual(render(patch, {}, 0), render(patch, {}, 0));
});

test('space changes the tail, hardness changes brightness and tightness changes timing', () => {
  const p = dry(base);
  const direct = render(p);
  const room = render(p, { space: 1 });
  const late = x => x.subarray(Math.ceil(0.35 * 44100));
  assert.ok(rms(late(room)) > 0.001);
  assert.ok(rms(late(direct)) < 1e-5);
  assert.deepEqual(render({ ...p, room: 1 }, { space: 0 }), direct);
  assert.ok(crossings(render(p, { hardness: 1 }).subarray(0, 3000)) >
            crossings(render(p, { hardness: 0 }).subarray(0, 3000)));
  const slow = render(p, { tightness: 0 }), fast = render(p, { tightness: 1 });
  // Compare the same late window on all three gestures. At least a 6 dB
  // step per setting, with a measurable tail when the material is loose.
  const tail = samples => rms(samples.subarray(6200, 9200));
  assert.ok(tail(slow) > 0.002);
  assert.ok(tail(slow) > 2 * tail(direct));
  assert.ok(tail(direct) > 2 * tail(fast));
  assert.ok(tail(fast) < 0.002);
});

test('FM sweep, noise color, resonance and material change the sound', () => {
  const fm = { ...base, kind: 'fm', material: 'sine', texture: 0, frequency: 2400, endFrequency: 170 };
  const chirp = render(dry(fm));
  assert.ok(crossings(chirp.subarray(0, 2500)) > crossings(chirp.subarray(5000, 7500)) * 2);
  const noise = { ...base, kind: 'noise', material: 'white', q: 0.6 };
  const bright = render(dry(noise)), dark = render(dry({ ...noise, material: 'brown' }));
  assert.ok(crossings(bright.subarray(0, 5000)) > crossings(dark.subarray(0, 5000)));
  assert.notDeepEqual(render(dry({ ...noise, q: 10 })), bright);
  assert.notDeepEqual(render(dry({ ...base, material: 'wood' })), render(dry({ ...base, material: 'metal' })));
});

test('no tail from silence, no hard clipping even with high drive, short sounds and sample-rate edges', () => {
  const silence = render({ ...airlock, layers: [], room: 1 });
  assert.ok(silence.every(x => x === 0));
  for (const rate of [8000, 22050, 44100, 48000, 96000]) {
    const stress = {
      duration: 0.18, drive: 1, room: 1,
      layers: Array.from({ length: 12 }, (_, i) => ({
        ...base, kind: ['noise', 'fm', 'modal'][i % 3], gain: 1, q: i % 2 ? 16 : 0.3,
        frequency: i % 2 ? 20 : 18000, endFrequency: i % 2 ? 18000 : 20,
        attack: 0, decay: 0.12, texture: 1
      }))
    };
    const samples = render(stress, { hardness: 1 }, 0, rate);
    assert.equal(samples.length, Math.round(0.18 * rate));
    assert.ok(samples.every(x => Number.isFinite(x) && Math.abs(x) <= 0.921));
  }
  assert.throws(() => render({ ...latch, duration: 0 }), RangeError);
  assert.throws(() => render(latch, {}, 1, -1), RangeError);
});

test('WAV headers and signed PCM conversion', () => {
  const input = new Float32Array([-2, -1, 0, 1, 2, NaN]);
  const wav = encodeWav(input, 48000);
  assert.ok(wav instanceof Uint8Array);
  const view = new DataView(wav.buffer);
  const text = (a, n) => new TextDecoder().decode(wav.subarray(a, a + n));
  assert.equal(text(0, 4), 'RIFF');
  assert.equal(view.getUint32(4, true), wav.length - 8);
  assert.equal(text(8, 8), 'WAVEfmt ');
  assert.equal(view.getUint16(20, true), 1);
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint32(24, true), 48000);
  assert.equal(view.getUint32(28, true), 96000);
  assert.equal(view.getUint16(32, true), 2);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(text(36, 4), 'data');
  assert.equal(view.getUint32(40, true), input.length * 2);
  assert.deepEqual(Array.from(input, (_, i) => view.getInt16(44 + i * 2, true)), [-32768, -32768, 0, 32767, 32767, 0]);
});

test('standalone script is self-contained, starts a connected Web Audio source and exactly reproduces the preview', () => {
  const macros = { hardness: 0.73, tightness: 0.61, space: 0.21 };
  const patch = { ...latch, name: '</script><script>throw 2</script>' };
  const source = standalone(patch, macros, 654);
  assert.ok(!source.includes('</script>'));
  const play = runInNewContext(source + '\nplayFoley;', Object.create(null));
  const ctx = {
    destination: {}, sampleRate: 48000,
    createBuffer(channels, n, rate) {
      assert.equal(channels, 1);
      assert.equal(rate, 44100);
      const data = new Float32Array(n);
      return { getChannelData(i) { assert.equal(i, 0); return data; } };
    },
    createBufferSource() {
      return {
        connect(destination) { this.destination = destination; },
        start() { this.started = true; }
      };
    }
  };
  for (const seed of [undefined, 912]) {
    const node = play(ctx, seed);
    assert.equal(node.started, true);
    assert.equal(node.destination, ctx.destination);
    assert.deepEqual(node.buffer.getChannelData(0), render(patch, macros, seed ?? 654));
  }
});

test('five gestures vary the physical timing, spectrum and level of a short two-strike effect', () => {
  const start = 0.025;
  const patch = {
    duration: 0.33, room: 0.22, drive: 0.22,
    layers: [{ ...base, gain: 0 }, { ...base, start, attack: 0.001, decay: 0.095, frequency: 1415, endFrequency: 1420 }]
  };
  const samples = [2, 3, 4, 5, 6].map(seed => render(patch, {}, seed));
  const times = samples.map(s => s.findIndex(x => x !== 0));
  const levels = samples.map(s => 20 * Math.log10(rms(s)));
  const bright = samples.map((s, i) => crossings(s.subarray(times[i], times[i] + 1100)));
  const range = values => Math.max(...values) - Math.min(...values);
  assert.ok(range(times) > 0.008 * 44100 && range(times) < 0.024 * 44100);
  assert.ok(range(levels) > 1 && range(levels) < 7);
  assert.ok(range(bright) >= 4);
  assert.ok(samples.every(s => s.length === Math.round(44100 * patch.duration)));
  assert.deepEqual(samples[0], render(patch, {}, 2));
});

test('a long modal onset builds toward the requested attack instead of decaying under its envelope', () => {
  for (const rate of [8000, 22050, 44100, 48000, 96000]) {
    const signal = render(dry({ ...base, attack: 0.15, decay: 0.24 }), neutral, 1, rate);
    const quiet = rms(signal.subarray(0, Math.round(rate * 0.035)));
    const nearPeak = rms(signal.subarray(Math.round(rate * 0.124), Math.round(rate * 0.154)));
    assert.ok(nearPeak > 0.04 && nearPeak > 8 * quiet, 'attack shape at ' + rate);
  }
});

test('optional signed PCM respects speed, gain, cutoff, seeded variation and standalone playback', () => {
  const pcm = Buffer.alloc(2 * 2204);
  for (let i = 0; i < 2204; ++i) pcm.writeInt16LE([0, 6000, 0, -6000][i % 4], i * 2);
  const sample = { pcm: pcm.toString('base64'), rate: 22050, gain: 0.72, speed: 1, cutoff: 10000 };
  const base = { duration: 0.48, drive: 0.1, room: 0, layers: [], sample };
  const play = overrides => render({ ...base, sample: { ...sample, ...overrides } });
  const direct = play({}), fast = play({ speed: 2 }), slow = play({ speed: 0.4 });
  assert.ok(peak(direct) > 0.12 && Math.min(...direct) < -0.12);
  assert.ok(rms(slow.subarray(6500, 9000)) > 0.02);
  assert.ok(rms(fast.subarray(6500, 9000)) < 0.0001);
  assert.ok(rms(play({ cutoff: 300 })) < rms(direct) * 0.05);
  assert.ok(rms(play({ gain: 0.18 })) < rms(direct) * 0.3);
  assert.equal(peak(play({ gain: 0 })), 0);
  assert.notDeepEqual(direct, render(base, neutral, 4));
  const script = standalone(base, neutral, 4);
  const fn = runInNewContext(script + '\nplayFoley;', { atob });
  const context = {
    destination: {},
    createBuffer(channels, n) {
      const mono = new Float32Array(n);
      return { getChannelData() { return mono; } };
    },
    createBufferSource() { return { connect() {}, start() {} }; }
  };
  assert.deepEqual(fn(context).buffer.getChannelData(0), render(base, neutral, 4));
});

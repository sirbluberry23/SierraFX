/**
 * SierraFX. Original deterministic one-shot synthesis, independent of the DOM.
 * All frequency values are hertz. Times are seconds. Decay spans the end of
 * the attack to roughly -60 dB. Duration includes the room tail.
 *
 * All render helpers intentionally live inside render. The standalone export
 * embeds this very function to stay sample-identical with offline previews.
 */
export function render(patch, macros = {}, seed = 1, rate = 44100) {
  if (!patch || !Array.isArray(patch.layers)) throw new TypeError('Expected a patch with layers.');
  if (!Number.isInteger(rate) || rate < 8000 || rate > 192000) throw new RangeError('Invalid sample rate.');
  if (!Number.isFinite(patch.duration) || patch.duration <= 0 || patch.duration > 60) {
    throw new RangeError('Duration must be positive and at most 60 seconds.');
  }
  const length = Math.max(1, Math.round(rate * patch.duration));
  const mix = new Float32Array(length);
  const tau = Math.PI * 2, log1000 = Math.log(1000);
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const number = (x, fallback) => Number.isFinite(x) ? x : fallback;
  const knob = (x, fallback = 0.5) => clamp(number(x, fallback), 0, 1);
  const hz = x => clamp(x, 20, rate * 0.45);
  const hard = 2 * knob(macros.hardness) - 1;
  const tight = 2 * knob(macros.tightness) - 1;
  const space = 2 * knob(macros.space) - 1;
  const room = knob(patch.room, 0);
  const wet = space < 0 ? room * (1 + space) : room + (1 - room) * space;
  const drive = knob(patch.drive, 0);

  // Independent streams keep one layer's noise from changing the next layer.
  function stream(index) {
    let word = Math.imul(((seed | 0) ^ Math.imul(index + 13, 0x9e3779b9)), 0x85ebca6b) >>> 0;
    if (!word) word = 0x51ed270b;
    function bipolar() {
      word ^= word << 13;
      word ^= word >>> 17;
      word ^= word << 5;
      return (word >>> 0) / 2147483648 - 1;
    }
    bipolar();
    bipolar();
    return bipolar;
  }
  const global = stream(-1);
  const commonPitch = 2 ** (0.036 * global());
  const commonPace = (1 + 0.028 * global()) * 2 ** (-0.27 * tight);

  // Seed 1 is the reference take. A golden-ratio step spreads adjacent
  // seeds across a natural range of strike strengths. The same gesture
  // drives every layer, keeping a click and its body impact together.
  const varied = (seed | 0) !== 1;
  const gesture = stream(-2);
  const phase = (seed | 0) * 0.6180339887498949;
  const force = varied ? 1.9 * (phase - Math.floor(phase) - 0.5) + 0.05 * gesture() : 0;
  const speed = varied ? 0.34 * force + 0.065 * gesture() : 0;
  const sustain = varied ? 0.18 * force + 0.22 * gesture() : 0;

  const ease = x => {
    const v = clamp(x, 0, 1);
    return v * v * (3 - 2 * v);
  };

  // One damped response. A complex rotation avoids a sine call per sample.
  // Branches with a pitch bend update the angle every ~0.7 ms. Attack and
  // onset delay are independent so a stress wave can precede the panel flex.
  function resonator(out, start, frequency, level, rise, t60, rng, bend = 1) {
    const length = Math.min(out.length - start, Math.round(t60 + rise));
    if (length < 2 || frequency < 22 || frequency > rate * 0.476) return;
    const decay = Math.exp(-log1000 / Math.max(1, t60));
    const phase = Math.PI * rng();
    let x = level * Math.cos(phase), y = level * Math.sin(phase);
    const block = bend === 1 ? length : Math.max(12, Math.round(rate * 0.0007));
    const bendStep = bend ** block;
    for (let first = 0; first < length; first += block) {
      const angle = tau * frequency / rate;
      const c = Math.cos(angle), s = Math.sin(angle);
      const end = Math.min(length, first + block);
      const guard = clamp((0.475 - frequency / rate) / 0.09, 0, 1);
      for (let j = first; j < end; j++) {
        out[start + j] += (j < rise ? ease(j / rise) : 1) * y * guard;
        const loss = j < rise ? 1 : decay;
        const next = x * c - y * s;
        y = (x * s + y * c) * loss;
        x = next * loss;
      }
      frequency *= bendStep;
    }
  }

  // A short, band-limited burst from surface asperities striking or dragging.
  function burst(out, start, level, low, high, duration, rng) {
    const n = Math.min(out.length - start, Math.round(duration));
    const lo = 1 - Math.exp(-tau * low / rate), hi = 1 - Math.exp(-tau * high / rate);
    const scale = level * Math.sqrt(3 * (2 - hi) / hi);
    const rise = Math.max(2, Math.round(Math.min(n * 0.15, rate * 0.00031)));
    let l = 0, h = 0;
    for (let i = 0; i < n; i++) {
      h += hi * (rng() - h);
      l += lo * (h - l);
      const env = (1 - i / n) ** 3 * Math.min(1, i / rise);
      out[start + i] += (h - l) * scale * env;
    }
  }

  function layer(layer, index) {
    if (!layer) return;
    const random = stream(index);
    const start = clamp(number(layer.start, 0), 0, patch.duration);
    const touch = stream(index + 256);
    // Compress or stretch close contacts together. Bound the absolute
    // displacement for late events in longer patches.
    const time = start * commonPace + Math.min(0.005, start * 0.04) * random();
    const drift = varied ? -Math.min(start, 0.12) * speed + Math.min(0.005, start * 0.11) * touch() : 0;
    const offset = Math.max(0, Math.round((time + Math.min(drift, 0.5 * Math.max(0, patch.duration - time))) * rate));
    const emphasis = varied ? 0.30 * force + 0.24 * touch() : 0;
    const gain = knob(layer.gain, 0.6) * (1 + 0.065 * random()) * 2 ** emphasis;
    if (gain === 0 || offset >= length) return;
    const attackScale = 2 ** (-0.32 * tight - 0.76 * hard - 0.49 * force + (varied ? 0.21 * touch() : 0));
    const decayScale = 2 ** (-0.81 * tight + sustain + (varied ? 0.16 * touch() : 0)) * (1 + 0.036 * random());
    const attack = Math.max(2, Math.round(rate * clamp(number(layer.attack, 0.001), 0, 60) * attackScale));
    const decay = Math.max(3, Math.round(rate * clamp(number(layer.decay, 0.25), 0.001, 60) * decayScale));
    const total = attack + decay;
    const count = Math.min(length - offset, total);
    const ramp = Math.min(Math.ceil(rate * 0.003), Math.ceil(decay * 0.1));
    const texture = knob(knob(layer.texture) * (varied ? 1 + 0.19 * touch() + 0.13 * force : 1));
    const q = clamp(number(layer.q, 1) * (varied ? 2 ** (sustain + 0.36 * touch()) : 1), 0.3, 16);
    const isNoise = layer.kind === 'noise';
    const shift = varied ? (isNoise ? 0.21 : layer.kind === 'fm' ? 0.095 : 0.065) * force + 0.022 * touch() : 0;
    const pitch = commonPitch * 2 ** ((isNoise ? 0.70 : 0.22) * hard + 0.025 * random() + shift);
    const nominal = number(layer.frequency, isNoise ? 2400 : 500);
    const f0 = hz(nominal * pitch), f1 = hz(number(layer.endFrequency, nominal) * pitch);
    const ratio = Math.exp(Math.log(f1 / f0) / (total - 1));

    // Raised-cosine onsets suppress clicks. Long pressure sweeps sustain
    // more than instantaneous impacts. Fade the last few samples to zero.
    const curvature = 1 + (isNoise ? 0.94 : 0.56) * Math.min(1, 5 * attack / decay);
    function envelope(i) {
      if (i < attack) return gain * (0.5 - 0.5 * Math.cos(Math.PI * i / attack));
      const u = (i - attack) / decay;
      return gain * Math.exp(-log1000 * u ** curvature) * Math.min(1, (total - 1 - i) / ramp);
    }

    if (layer.kind === 'modal') {
      const body = new Float32Array(count);
      const wood = layer.material === 'wood', stone = layer.material === 'stone';
      const plastic = layer.material === 'plastic', ceramic = layer.material === 'ceramic';
      const glass = layer.material === 'glass', metal = !glass && !ceramic && !plastic && !stone && !wood;
      const motion = stream(index + 513), flight = stream(index + 837);
      const weight = 1 - ease((Math.log2(f0 / 115) + 0.24) / 3.8);
      const size = 0.76 + 0.44 * weight;
      const reach = (q / 4) ** 0.26 * decayScale *
        clamp(decay / (rate * decayScale * 0.17), 0.35, 5) ** 0.48;
      const brightness = 2 ** (0.57 * hard + 0.25 * force);
      const ring = ease((q - 4) / 8) * (1 - 0.76 * texture);
      const transient = 1 - ease((attack / rate - 0.011) / 0.029);
      const rough = texture * transient;
      const loose = ease((rough - 0.52) / 0.42) * ease((decay / rate - 0.09) / 0.19);
      const travel = Math.max(0.0001, Math.min(attack / rate, 0.016));
      const base = clamp(f0 * 0.86, 52, 780);
      const panel = clamp(0.34 * f0 + 230, 240, 1190);
      const contact = clamp(0.71 * f0 + 1450, 1350, 5400) * brightness;
      const modes = [];
      const position = 0.20 + 0.14 * motion();
      const cutoff = (wood ? 2300 : stone ? 3320 : plastic ? 3940 : ceramic ? 6830 : glass ? 9850 : 6810) *
        brightness / (1 + 0.46 * weight + 43 * Math.min(travel, 0.008));

      // Keep the geometry stable across strikes. Moving the contact point
      // excites different mode shapes, softer blows radiate fewer high modes.
      function mode(f, level, life, delay, rise, split = 0) {
        if (f < 22 || f > rate * 0.476) return;
        const shape = 0.63 + 0.49 * Math.abs(Math.sin((1 + modes.length) * position * Math.PI));
        const a = level * shape / Math.sqrt(1 + (f / cutoff) ** 2.8);
        const tail = Math.min(decay, life * reach * rate * (1 + 0.12 * motion()));
        modes.push([f, a, tail, delay, rise]);
        if (split) modes.push([f * (1 + split), a * 0.53, tail * 0.91, delay + 0.00021, rise]);
      }
      function family(n, anchor, spread, loudness, life, onset, rise) {
        for (let j = 0; j < n; j++) {
          const d = (j * 0.61803399 + 0.24) % 1;
          const f = anchor * 2 ** (spread * ((j + 0.14 + 0.72 * d) / n - 0.5));
          mode(f, loudness * (1 + 0.34 * motion()) / Math.sqrt(n),
               life * (1 + 0.27 * motion()), onset * (1 + 0.60 * motion()), rise);
        }
      }

      if (glass || ceramic) {
        // Uneven vessel rims split otherwise degenerate bending modes.
        // Porcelain transfers more energy into its foot and damps sooner.
        const ratios = glass ? [1, 2.307, 3.81, 5.597, 7.808, 10.27, 13.207]
                             : [1, 1.548, 2.161, 2.815, 3.47, 4.136, 5.478, 7.15];
        ratios.forEach((m, j) => {
          const life = (glass ? 0.228 + 0.29 * ring : 0.148 + 0.151 * ring) *
            (1 - rough * (glass ? 0.51 : 0.38)) / (1 + (glass ? 0.19 : 0.31) * j);
          const level = (glass ? 0.44 : 0.38) * m ** (glass ? -0.52 : -0.33);
          mode(f0 * m, level, life, 0.00015 * j, 0.49, j < 3 ? (0.0041 + 0.0076 * rough) * (1 + 0.42 * j) : 0);
        });
        // Radiation from the rest of the vessel trails the initial rim strike.
        family(8, panel * 1.2, 1.35, glass ? 0.27 : 0.53, 0.069, 0.0006, 0.8);
        family(12, contact * 1.77, 2.08, glass ? 0.56 : 0.73, 0.041, 0.00029, 0.2);
        family(7, contact * (glass ? 0.94 : 0.69), 1, 0.36, 0.102, 0.0015, 0.6);
        if (ceramic) {
          family(7, base * 0.72, 1.13, 0.31, 0.048, 0.0014, 0.86);
          mode(f0 * 0.665, 0.27, 0.103, 0.0015, 0.52);
        }
      } else if (wood) {
        // A wooden block bends along the grain and across it. The higher
        // bending modes vanish early, exposing the low, hollow knock.
        [1, 1.637, 2.756, 4.145, 5.396, 7.294, 8.934].forEach((m, j) =>
          mode(f0 * m, (j === 1 ? 0.39 : 0.57) / Math.sqrt(m),
               (0.113 + 0.015 * ring) * size / (1 + 0.41 * j), 0.00046, 0.6));
        family(9, base * 0.78, 1.2, 0.54 + 0.22 * weight, 0.118, 0.0018, 1.27);
        family(11, panel * 1.7, 2.05, 0.60, 0.057, 0.0008, 0.84);
        family(10, contact * 0.86, 1.7, 0.34, 0.016, 0.00019, 0.31);
      } else if (plastic) {
        // A thin moulded shell clicks at the edge, then its walls flex and
        // return a slightly delayed, heavily damped cavity resonance.
        mode(clamp(f0 * 0.58, 133, 930), 0.29, 0.041, 0.0014, 1.6);
        mode(clamp(f0 * 1.04, 255, 2345), 0.42, 0.048, 0.0007, 0.86);
        family(7, panel * 0.79, 1.4, 0.24 + weight * 0.12, 0.043, 0.0012, 1.1);
        family(9, clamp(f0 * 1.88, 490, 2670), 0.95, 0.56, 0.038, 0.0007, 0.43);
        family(12, contact * 1.53, 1.52, 0.89, 0.016, 0.00022, 0.24);
      } else if (stone) {
        // Densely scattered short modes and contact grit. A chipped edge
        // contributes a sharper flank without a sustained metallic ring.
        family(13, base, 1.52, 0.31 + weight * 0.41, 0.074 * size, 0.0017, 1.2);
        family(16, panel * 1.38, 2.47, 0.65, 0.050, 0.0007, 0.52);
        family(16, contact * 0.72, 1.67, 0.66, 0.032, 0.00022, 0.21);
        family(12, contact * 1.51, 1.59, 0.29 + 0.31 * rough, 0.017, 0.00036, 0.28);
      } else {
        // Metal skin and frame. Paired modes beat against one another as
        // diffuse high-frequency contact gives way to the shell response.
        family(10, base, 1.55, 0.15 + 0.74 * weight, 0.157 * size, 0.0016 * size, 1.1);
        family(12, panel, 2.26, 0.37 + weight * 0.26, 0.111 * size, 0.00086, 0.5);
        family(14, contact, 2.3, 0.66 * (1.08 - 0.38 * weight), 0.045 * size, 0.00028, 0.15);
        family(8, contact * 2.2, 1.25, 0.32 * brightness, 0.031, 0.0002, 0.12);
        family(7, f0, 1.15, 0.15 + 0.22 * ring, 0.169 + 0.13 * ring, 0.001, 1);
        family(6, contact * 0.82, 1.46, 0.41 - 0.16 * weight, 0.142 + 0.067 * ring, 0.00064, 0.35);
        family(5, contact * 1.95, 1.24, 0.27, 0.084, 0.00077, 0.17);
        [1, 1.631, 2.719, 3.946, 6.382].forEach((m,j) =>
          mode(f0 * m, (0.13 + 0.18 * ring) / m ** 0.36, (0.176 + 0.21 * ring) / (1 + 0.23 * j),
               0.00051, 0.64, j < 2 ? 0.0072 : 0));
      }

      // One contact excites the material. Successive impacts re-excite a
      // subset of the same modes, losing treble as contact speed falls.
      function hit(start, strength, repeat = false) {
        if (start >= count || strength < 0.006) return;
        const pitch = ratio ** start * (1 + (repeat ? 0.0071 * motion() : 0));
        const pressure = repeat ? 0.47 + 0.44 * Math.sqrt(strength) : 1;
        // Restrict late, weak recontacts to a sparse set of the same modes.
        // Their small contact patches no longer flex the entire object.
        const densityScale = repeat ? 0.18 + 0.42 * strength : 1;
        const tilt = plastic ? Math.exp(-5.1 / rate) : 1;
        for (let j = 0; j < modes.length; j++) {
          const [f, level, life, delay, up] = modes[j];
          if (repeat && j > 3 && motion() > 2 * densityScale - 1) continue;
          const t60 = repeat ? life * (0.38 + 0.32 * strength + 0.16 * motion()) : life;
          const strikeRise = Math.min(t60 * 0.19, rate * (repeat ? 0.00038 : travel) * up);
          const swell = repeat ? 0 : 1 - transient;
          const rise = Math.max(2, Math.round(strikeRise * (1 - swell) + (attack - delay * rate) * swell));
          const flex = repeat && metal ? 0.37 + 1.12 * ease(f / 1150) : 1;
          const amp = strength * level * flex * (repeat ? (1.15 + 0.5 * motion()) * pressure ** (f / cutoff) : 1);
          resonator(body, start + Math.round(rate * delay), f * pitch, amp, rise, t60, random, j < 2 ? tilt * ratio : ratio);
        }
        const grain = (glass ? 0.25 : stone ? 0.55 : plastic ? 0.36 : wood ? 0.21 : 0.32) *
          (0.76 + 0.73 * rough) * brightness * transient;
        const band = contact * pressure * (wood ? 0.48 : stone ? 0.71 : 1);
        burst(body, start, grain * strength, band * 0.50, band * (metal ? 5 : 3.3),
              rate * (0.00365 + 0.005 * weight), random);
        const density = Math.floor(2 + 5 * rough + 3 * weight + (stone ? 6 : 0));
        for (let n = 0; n < density; n++) {
          const slip = (n + 0.05 + 0.38 * (1 + motion())) * (stone ? 0.0028 : 0.00094 + 0.00124 * texture);
          const power = grain * (1 - n / density) * (0.42 + 0.27 * motion());
          burst(body, start + Math.round(rate * slip), power * strength,
                panel * 0.8, band * 2.4, rate * (0.003 + 0.002 * motion()), random);
        }
      }
      hit(0, 1);
      // The strike briefly rubs or shifts the object. Use light, rolling
      // bursts in a material-dependent band, strongest against rough stone.
      if (transient > 0) {
        const rub = (stone ? 0.16 : wood ? 0.091 : plastic ? 0.088 : ceramic ? 0.094 : 0.073);
        const pulses = 4 + Math.floor((stone ? 21 : 11) * rough);
        const band = (wood ? 680 : plastic ? 1970 : stone ? 1520 : 2320) * brightness;
        let slip = 0.003;
        for (let j = 0; j < pulses; j++) {
          slip += (0.001 + 0.0027 * (1 + motion())) * (stone ? 1.28 : 0.79);
          const speed = (1 - j / pulses) * (1.05 + 0.43 * motion());
          const center = band * (0.72 + 0.55 * motion());
          if (stone && (j & 1)) {
            const point = (0.07 + 0.13 * rough) * speed * transient;
            resonator(body, Math.round(rate * slip), center, point, 0.00037 * rate, 0.024 * rate, random);
          }
          burst(body, Math.round(rate * slip), speed * rub * transient * (0.34 + 0.84 * rough),
                center * 0.31, center * 1.7, rate * (0.017 + 0.009 * motion()), random);
        }
      }
      const mass = (1 - ease((f0 - 92) / 202)) * transient * (metal ? 1 : stone ? 0.65 : wood ? 0.42 : 0);
      if (mass > 0) {
        const coupled = clamp(f0 * 0.83, 53, 132);
        for (let j = 0; j < 20; j++) {
          const contactTime = (0.003 + (1 + motion()) * 0.009) * rate;
          const bodyHz = coupled * 2 ** (-0.57 + (j + 0.28 * motion()) * 0.129);
          const tail = Math.min(1.24 * decay, rate * reach * (0.174 + 0.049 * motion()));
          const level = mass * (0.35 - 0.009 * j) * (1 + 0.33 * motion());
          resonator(body, Math.round(contactTime), bodyHz, level, rate * 0.0026, tail, random);
        }
      }
      if (transient > 0) {
        // A seated object has one fast return from its mount. A loose one
        // bounces with diminishing flight time and energy, then settles.
        const first = (plastic ? 0.010 : ceramic ? 0.013 : 0.008 + 0.009 * weight) * (1 + 0.32 * flight());
        const rebound = plastic ? 0.57 : stone ? 0.26 : wood ? 0.24 : metal ? 0.31 : ceramic ? 0.32 : 0.22;
        hit(Math.round(first * rate), rebound * transient * (0.85 + 0.43 * flight()), true);
        if (loose > 0.02) {
          const loss = metal ? 0.77 : plastic ? 0.73 : glass ? 0.78 : stone ? 0.58 : wood ? 0.64 : 0.71;
          let gap = Math.min(0.108 * rate, decay * 0.25) * (0.68 + 0.21 * flight());
          let at = first * rate + gap, level = (0.68 + 0.10 * flight()) * loose;
          for (let j = 0; j < 10 && at < decay * 0.83 && level > 0.022; j++) {
            hit(Math.round(at), level, true);
            if ((metal || stone) && flight() > 0.15) {
              hit(Math.round(at + (0.004 + 0.002 * flight()) * rate), 0.41 * level, true);
            }
            gap *= loss * (1 + 0.09 * flight());
            at += Math.max(0.0028 * rate, gap);
            level *= (loss + 0.06) * (0.96 + 0.13 * flight());
          }
        }
      }
      // Normalize a short-window peak, keeping the user's level control
      // independent of how many modes contribute to a particular material.
      const window = Math.max(4, Math.round(0.004 * rate));
      let sum = 0, power = 0;
      for (let i = 0; i < count; i++) {
        sum += body[i] * body[i];
        if (i >= window) sum -= body[i - window] * body[i - window];
        if (sum > power) power = sum;
      }
      const norm = gain * (0.39 + 0.20 * weight + 0.19 * mass) / Math.max(0.19, Math.sqrt(power / window));
      for (let i = 0; i < count; i++) {
        const onset = i < attack ? ease(i / attack) : 1;
        const gate = Math.min(1, (total - 1 - i) / Math.max(ramp, 0.08 * decay));
        mix[offset + i] += body[i] * norm * gate * (transient + (1 - transient) * onset);
      }
    } else if (isNoise) {
      // A brief impact should not grow a friction tail. For longer layers an
      // explicit gesture can decouple the excitation from the filter colour.
      const brown = layer.material === 'brown', pink = layer.material === 'pink';
      const span = total / rate;
      const auto = span < 0.072 ? 'contact'
        : !brown && f0 > 2100 && attack < 0.026 * rate ? 'air'
        : span > 0.47 && f0 < 1000 && f1 > f0 && texture > 0.3 ? 'motor'
        : texture > 0.58 && f0 < 3450 ? 'scrape'
        : texture > 0.52 && attack > rate * 0.03 ? 'cloth' : 'air';
      const mode = layer.motion && layer.motion !== 'auto' ? layer.motion : auto;
      const gravel = mode === 'gravel', cloth = mode === 'cloth';
      const motor = mode === 'motor', scrape = mode === 'scrape', air = mode === 'air';
      const profile = stream(index + 741), impact = stream(index + 742);
      const scale = brown ? 0.73 : pink ? 1 : 1.34;
      const center = clamp(Math.sqrt(f0 * f1), 120, 6800);
      const grains = (gravel || cloth || scrape) ? new Float32Array(count) : null;
      const warm = Math.max(2, rate * 0.00029);
      const seconds = n => Math.max(1, Math.round(rate * n));

      if (gravel) {
        // Weight transfers through little groups of stones. The first slip
        // releases neighbouring grains, each with its own mass and short ring.
        let pos = Math.min(Math.round(attack * 0.67), seconds(0.011));
        while (pos < count) {
          const tension = 0.81 + 0.29 * profile();
          const pieces = Math.round(1.96 + texture * 4.83 + 1.45 * profile());
          const u = pos / total;
          const base = clamp(f0 * (f1 / f0) ** u, 300, 4500);
          for (let j = 0; j < pieces; j++) {
            const delay = j === 0 ? 0 : seconds((0.017 + 0.023 * u) * (1 + profile()) ** 2 * 0.38);
            const at = pos + delay;
            if (at >= count) continue;
            const size = profile() + (j === 0 ? 0.12 : 0);
            const pitch = clamp(base * scale * 2 ** (-1.1 * size), 265, 4800);
            const weight = tension * (0.83 + 0.21 * size) * (j ? 0.56 : 1) * (0.9 + 0.55 * profile());
            // A dry fracture, two inharmonic stone modes, then loose sand.
            const t = rate * (0.019 + 0.007 * size + 0.005 * profile()) * (0.86 + 0.21 * Math.sqrt(q));
            burst(grains, at, 0.36 * weight, pitch * 0.45, 1900 + 1.5 * pitch, 0.28 * t, impact);
            resonator(grains, at, pitch, 0.46 * weight, warm, t, impact);
            resonator(grains, at, pitch * (2.01 + 0.27 * profile()), 0.34 * weight, warm * 0.66, t * 0.6, impact);
            if (!j) {
              burst(grains, at, 0.16 * weight, 240, 2100, 1.44 * t, impact);
              // Rebound intervals shorten as a piece loses momentum.
              let next = at, bounce = 0.016 + profile() * 0.007;
              for (let n = 0; n < 2 && next < count; n++) {
                next += seconds(bounce);
                resonator(grains, next, pitch * (1.1 + profile() * 0.18),
                  0.27 * weight / (n + 1), warm, 0.77 * t, impact);
                burst(grains, next, 0.19 * weight / (n + 1), 680, 4700, t * 0.22, impact);
                bounce *= 0.54;
              }
            }
          }
          pos += seconds((0.032 - 0.021 * texture) * (1 + 1.3 * u * u) * (1 + 0.74 * profile()));
        }
      } else if (cloth) {
        // Fold releases are soft, aperiodic and clustered. The weave drives
        // shorter, finer bursts instead of exciting a metal-like resonance.
        const tone = scale * (1100 + center * 0.91);
        let fold = 0;
        while (fold < count) {
          const tension = 0.69 + 0.47 * profile();
          const length = 0.039 + 0.026 * profile();
          burst(grains, fold, 0.15 * tension, 120, 470 + center * 0.24, length * rate * 1.8, impact);
          let j = fold;
          while (j < Math.min(count, fold + seconds(length))) {
            const height = tension * (0.8 + 0.64 * profile());
            burst(grains, j, 0.38 * height, tone * 0.36, tone * (1.54 + 0.63 * profile()),
              (0.011 + 0.008 * profile()) * rate, impact);
            j += seconds((0.0057 - 0.0033 * texture) * (1 + 0.73 * profile()));
          }
          fold += seconds(length * (1.13 + 0.55 * profile()));
        }
      } else if (scrape) {
        // A rail flexes repeatedly at the same modes. Contact pressure
        // alternately builds and breaks, with denser slips at higher speed.
        const anchor = clamp(center * scale, 250, 1850);
        let pos = 0, strain = 0.75;
        while (pos < count) {
          const u = pos / total;
          const velocity = 0.52 + 0.8 * Math.sin(Math.PI * u);
          strain = 0.69 * strain + 0.31 * (1 + 0.85 * profile());
          const strength = strain * (0.76 + 0.48 * profile());
          const reach = rate * (0.035 + 0.008 * Math.sqrt(q) + 0.017 * profile());
          burst(grains, pos, 0.28 * strength, 350, 2100 + 2.9 * anchor, 0.17 * reach, impact);
          for (const h of [0.77, 1.28, 2.36, 3.91, 6.7]) {
            const f = anchor * h * (1 + 0.026 * profile());
            resonator(grains, pos, f, 0.29 * strength * (1 + 0.56 * profile()),
              warm, reach * (1.2 - 0.04 * h), impact);
          }
          pos += seconds((0.0043 + 0.00445 * texture) * (1 + 0.73 * profile()) / velocity);
        }
      }
      // Distinct time scales for the overall hand motion, local stress and
      // low-frequency jet turbulence. Normalize each pole for sample rate.
      const pole = f => 1 - Math.exp(-tau * f / rate);
      const norm = a => Math.sqrt((2 - a) / a);
      const sway = pole(cloth ? 9 : air ? 6 : 16);
      const ripple = pole(35 + texture * (cloth ? 115 : 202));
      const body = pole(motor ? 1280 : Math.min(710, 107 + 0.14 * center));
      const swell = norm(sway), rippleScale = norm(ripple), bodyScale = norm(body);
      const lift = (1 + 0.18 * hard) * (gravel ? 0.82 : cloth ? 0.43 : scrape ? 0.46 : 0.31);
      const k = 1 / q;
      const curve = motor ? 5.8 : scrape ? 3.7 : gravel ? 3.02 : cloth ? 2.74 : air ? 1.42 : 1.22;
      const hue = air ? 0.13 : cloth ? 0.27 : 0.083;
      const flutter = (cloth ? 0.3 : motor ? 0.078 : 0.16) * texture;
      const fine = (cloth ? 0.42 : 0.19) * texture;
      // Gentle second-order rolloff keeps the upper-octave energy of
      // commutator hiss, cloth and granular contacts tied to their scale.
      const edge = motor ? 1900 + 2.1 * center : cloth ? 3200 + center
        : scrape ? 3100 + 2 * center : gravel ? 5100 + 1.8 * center
        : air ? 4800 + 2 * center : 18000;
      const dull = pole(Math.min(18000, edge * (0.78 + 0.22 * scale)));
      let near = 0, far = 0;
      const sqrt3 = 1.7320508075688772;
      let f = f0, state1 = 0, state2 = 0, flutterState = 0, grain = 0, pressure = 0;
      let shaft = 0, bearing = 0, brush = 0;
      // Interpolate coefficients between sub-millisecond filter updates.
      const block = Math.max(2, Math.round(rate * 0.00043));
      const bend = ratio ** block;
      let g = Math.tan(Math.PI * f0 / rate), slope = 0;
      for (let i = 0; i < count; i++) {
        const input = sqrt3 * random();
        flutterState += sway * (sqrt3 * profile() - flutterState);
        grain += ripple * (sqrt3 * random() - grain);
        pressure += body * (input - pressure);
        const motion = clamp(flutterState * swell, -2.2, 2.2);
        if (i % block === 0) {
          const next = hz(f * bend * (1 + hue * motion * (0.48 + 0.52 * texture)));
          slope = (Math.tan(Math.PI * next / rate) - g) / block;
        }
        g += slope;
        // Stable state-variable filter, normalized for its bandwidth.
        const a1 = 1 / (1 + g * (g + k)), a2 = g * a1;
        const v1 = a1 * state1 + a2 * (input - state2);
        const v2 = state2 + g * v1;
        state1 = 2 * v1 - state1;
        state2 = 2 * v2 - state2;
        const bandGain = Math.sqrt(k / a2);
        const band = v1 * bandGain, low = v2 * bandGain / Math.sqrt(1 + g * k);
        const colour = brown ? low : pink ? (low + band) * Math.SQRT1_2 : band;
        const fluctuation = clamp(1 + flutter * motion + fine * grain * rippleScale, 0.11, 2.1);
        const depth = pressure * bodyScale;
        let dry;
        if (motor) {
          // The commutator spins with the drive, so the brush hiss and casing
          // vibration speed up together. Slightly uneven tooth spacing keeps
          // the shaft from sounding like a clean pitched oscillator.
          const rpm = Math.min(f, 670, rate * 0.058);
          shaft += tau * rpm / rate * (1 + 0.013 * motion + 0.0024 * grain * rippleScale);
          bearing += tau * (7 + 0.125 * rpm) / rate;
          const load = Math.sin(bearing);
          const twist = 0.32 * load + 0.13 * motion;
          const teeth = Math.sin(shaft * 4.76 + twist * 2.7);
          const rough = texture * (0.58 * teeth + 0.28 * load);
          brush += 0.36 * (input - brush);
          dry = (0.36 * colour + 0.52 * depth + 0.23 * brush) * (1 + rough)
              + 0.27 * Math.sin(shaft + twist) + 0.22 * Math.sin(2.04 * shaft - twist)
              + (0.2 + 0.19 * texture) * teeth;
          dry *= fluctuation;
        } else if (gravel) {
          dry = grains[i] + (0.062 + 0.03 * texture) * colour * fluctuation;
        } else if (cloth) {
          dry = (0.31 * colour + 0.07 * depth) * fluctuation + (0.94 + 0.61 * texture) * grains[i];
        } else if (scrape) {
          dry = (0.18 * colour + 0.074 * band) * fluctuation + (0.88 + 0.92 * texture) * grains[i];
        } else {
          // Fast open jet, then a progressively softer broadband tail.
          const release = air ? ease((i - attack) / decay) : 0;
          dry = ((0.84 - 0.21 * release) * colour + (air ? 0.24 + 0.13 * release : 0.08) * depth) * fluctuation;
        }
        near += dull * (dry - near);
        far += dull * (near - far);
        const env = i < attack ? ease(i / attack) :
          Math.exp(-log1000 * ((i - attack) / decay) ** curve);
        mix[offset + i] += far * lift * gain * env * Math.min(1, (total - 1 - i) / ramp);
        f *= ratio;
      }
    } else if (layer.kind === 'fm') {
      let carrier = 0, modulator = 0, step = tau * f0 / rate;
      // A slow ramp into a sustained low tone calls for bearing flutter and
      // brush noise. Keep short UI snaps and impact bodies unpitched in time.
      const motor = layer.motion === 'motor' || ((!layer.motion || layer.motion === 'auto') &&
        attack > rate * 0.03 && decay > rate * 0.21 && Math.max(f0, f1) < 800);
      const multiple = 1.351 + texture * 1.272 + 0.032 * random();
      const sideband = Math.max(0, (rate * 0.46 / Math.max(f0, f1) - 1) / multiple - 0.65);
      const amount = Math.min(sideband, texture * (3.6 + 1.15 * hard));
      const fall = Math.exp(-8.5 * Math.sqrt(1.4 / q) / decay);
      const mass = motor ? 0 : ease((465 - f0) / 310) * (1 - ease((attack / rate - 0.012) / 0.041));
      const flex = mass > 0 ? new Float32Array(count) : null;
      if (mass > 0) {
        for (let j = 0; j < 14; j++) {
          const f = f0 * 2 ** ((j + 0.34 * touch()) * 0.24 - 0.77);
          const response = Math.min(decay, rate * (0.113 + 0.061 * touch()));
          resonator(flex, Math.round((1 + touch()) * rate * 0.0017), f, 0.24, attack, response, touch);
        }
        burst(flex, 0, 0.28, 320, 1700, rate * 0.021, touch);
      }
      const speed = 1 - Math.exp(-tau * 15 / rate), film = 1 - Math.exp(-tau * 1750 / rate);
      const jitter = Math.sqrt((2 - speed) / speed);
      const friction = (0.23 + 0.24 * texture) * Math.sqrt((2 - film) / film);
      let transient = 1, shaft = 0, load = 0, brush = 0, casing = 0;
      for (let i = 0; i < count; i++) {
        if (motor) {
          load += speed * (touch() - load);
          brush += film * (random() - brush);
          casing += film * (brush - casing);
          const wobble = load * jitter;
          const direct = Math.min(step, tau * 0.06);
          shaft += direct * 0.12;
          const flutter = Math.sin(shaft);
          carrier += direct * (1 + 0.013 * wobble + 0.011 * flutter);
          modulator += direct * multiple;
          const torsion = (0.2 + 0.42 * texture) * Math.sin(modulator + flutter);
          const vibration = 0.45 * Math.sin(carrier + torsion)
            + 0.26 * Math.sin(2.07 * carrier + 0.31 * wobble)
            + (0.115 + 0.038 * Math.sqrt(q)) * Math.sin(4.73 * carrier - 0.57 * flutter);
          const buzz = vibration * (0.87 + 0.14 * wobble) + friction * casing * (1 + flutter * 0.41);
          const env = i < attack ? ease(i / attack) :
            Math.exp(-log1000 * ((i - attack) / decay) ** 4.2);
          mix[offset + i] += gain * env * Math.min(1, (total - 1 - i) / ramp) * buzz;
        } else {
          const phase = carrier + (0.12 + 0.88 * transient) * amount * Math.sin(modulator);
          const body = flex ? mass * flex[i] : 0;
          mix[offset + i] += ((0.87 - mass * 0.49) * Math.sin(phase) + body) * envelope(i);
          carrier += step;
          modulator += step * multiple;
          if (i >= attack) transient *= fall;
        }
        step *= ratio;
      }
    }
  }
  patch.layers.forEach(layer);

  // Optional user recording. The same portable signed-PCM decoder is
  // included in the standalone script. All layers share the room and bus.
  if (patch.sample && patch.sample.pcm) {
    const sample = patch.sample;
    const bytes = atob(sample.pcm);
    const frames = Math.floor(bytes.length / 2);
    const pcm = new Float32Array(frames);
    const speed = clamp(number(sample.speed, 1), 0.4, 2) * (varied ? 1 + 0.026 * force : 1);
    const inputRate = clamp(number(sample.rate, 22050), 1000, 192000) * speed;
    const step = inputRate / rate;
    // A two-pole Butterworth low-pass acts before linear resampling. Its
    // cutoff is expressed at playback pitch, with headroom below Nyquist.
    const cutoff = clamp(number(sample.cutoff, 10000), 100, 10000);
    const g = Math.tan(Math.PI * Math.min(cutoff, 0.46 * rate, 0.46 * inputRate) / inputRate);
    const a = 1 / (1 + g * (g + Math.SQRT2));
    let s1 = 0, s2 = 0;
    for (let i = 0; i < frames; ++i) {
      const word = bytes.charCodeAt(i * 2) | (bytes.charCodeAt(i * 2 + 1) << 8);
      const input = (word >= 32768 ? word - 65536 : word) / 32768;
      const band = a * (s1 + g * (input - s2));
      pcm[i] = s2 + g * band;
      s1 = 2 * band - s1;
      s2 = 2 * pcm[i] - s2;
    }
    const gain = knob(sample.gain, 1);
    for (let i = 0; i < length; i++) {
      const pos = i * step, j = Math.floor(pos);
      if (j >= frames) break;
      mix[i] += gain * (pcm[j] + ((pcm[j + 1] ?? 0) - pcm[j]) * (pos - j));
    }
  }

  if (wet > 0) {
    // Early reflections. Mirror the source across each room surface, then
    // compute excess path length over the direct arrival (343 m/s). Vary
    // the strike position by a few cm across seeds, not the dimensions.
    const dimensions = [3.4 + 13.1 * wet, 2.83 + 9.87 * wet, 2.31 + 4.61 * wet];
    const position = stream(-21);
    const s = [dimensions[0] * .374, dimensions[1] * .308, .91];
    if (varied) for (let j = 0; j < 3; ++j) s[j] += .047 * position();
    const m = [dimensions[0] * .437, dimensions[1] * .424, 1.42];
    const distance = point => Math.hypot(point[0]-m[0],point[1]-m[1],point[2]-m[2]);
    const direct = distance(s);
    const early = new Float32Array(length);
    // Filter every wall separately. Later paths lose more top end to air
    // and furnishings. Add into a separate buffer to avoid comb feedback.
    for (let wall = 0; wall < 6; ++wall) {
      const mirror = s.slice(), axis = wall >> 1;
      mirror[axis] = (wall & 1 ? 2 * dimensions[axis] : 0) - mirror[axis];
      const extra = distance(mirror) - direct;
      const taps = rate * extra / 343;
      const begin = Math.floor(taps), frac = taps - begin;
      const cut = [7400,5950,8150,4930,9600,6230][wall] / (1 + .045 * extra);
      const alpha = 1 - Math.exp(-tau * cut / rate);
      const gain = [1,.87,.94,.8,.68,.72][wall] * Math.sqrt(direct / (extra + direct));
      let filtered = 0, prev = 0;
      for (let i = begin; i < length; ++i) {
        filtered += alpha * (mix[i-begin] - filtered);
        early[i] += gain * (filtered + frac * (prev - filtered));
        prev = filtered;
      }
    }

    // Three lossless all-passes scatter the send before it enters an
    // eight-line feedback network. Noncoincident paths blur individual
    // echoes. A short room has a faster low-frequency decay, and every
    // wall bounce absorbs more energy above the crossover.
    const size = .44 + .94 * wet;
    const rt = .18 + 1.95 * wet ** 1.43;
    const tail = new Float32Array(length);
    const sendPole = 1 - Math.exp(-tau * (8800 - wet*3500) / rate);
    let send = 0;
    for (let i=0;i<length;++i) {
      send += sendPole * (mix[i] + .24*early[i] - send);
      tail[i] = send;
    }
    for (const [seconds, g] of [[.00153,.71],[.00337,-.64],[.00619,.56]]) {
      const scatter = new Float32Array(Math.round(rate * seconds * size) | 1);
      let k = 0;
      for (let i = 0; i < length; ++i) {
        const x = tail[i], y = scatter[k] - g * x;
        scatter[k] = x + g * y;
        tail[i] = y;
        if (++k === scatter.length) k = 0;
      }
    }

    const slots = [0.01129,0.01483,0.01841,0.02123,0.02539,0.03001,0.03421,0.04013]
      .map(t => new Float32Array(Math.round(rate * t * size) | 1));
    const pointers = new Int32Array(8);
    const filtered = new Float64Array(8), t = new Float64Array(8);
    const low = slots.map(line => Math.exp(-log1000 * line.length / (rate * rt)));
    const high = low.map(g => g ** (3.9 - .7 * wet));
    const k = Math.tan(Math.PI * Math.min(.37, (4150 - 1680 * wet) / rate));
    const pole = k / (1 + k);
    const norm = 1 / Math.sqrt(8);
    const earlyLevel = (.16 + .10 * wet) * wet;
    const tailLevel = .86 * wet;
    const bassPole = 1 - Math.exp(-tau * 61 / rate);
    // Taper only the diffuse tail ahead of a short clip's boundary. This
    // avoids a sudden gate when the event is shorter than the decay time.
    const releaseSamples = Math.min(.34*length, rate*(.028 + .155*wet));
    let bass = 0;
    for (let i = 0; i < length; ++i) {
      let output = 0;
      for (let j = 0; j < 8; ++j) {
        const v = slots[j][pointers[j]];
        // Complementary one-pole split. Both bands are attenuated at
        // every trip around the room, matching the length of each path.
        const delta = (v - filtered[j]) * pole;
        const l = filtered[j] + delta;
        filtered[j] = l + delta;
        t[j] = l * low[j] + (v - l) * high[j];
        output += (j === 1 || j === 2 || j === 3 || j === 6) ? -v : v;
      }
      // Orthogonal Hadamard butterfly, with signed input projections.
      const a=t[0]+t[1], b=t[0]-t[1], c=t[2]+t[3], d=t[2]-t[3];
      const e=t[4]+t[5], f=t[4]-t[5], g=t[6]+t[7], h=t[6]-t[7];
      const x=tail[i];
      t[0] = a+c+e+g+x; t[4] = a+c-e-g-x;
      t[1] = b+d+f+h+x; t[5] = b+d-f-h+x;
      t[2] = a-c+e-g-x; t[6] = a-c-e+g-x;
      t[3] = b-d+f-h+x; t[7] = b-d-f+h-x;
      for (let j = 0; j < 8; ++j) {
        slots[j][pointers[j]] = norm * t[j];
        if (++pointers[j] === slots[j].length) pointers[j] = 0;
      }
      bass += bassPole * (output - bass);
      const remain = length - 1 - i;
      const envelope = remain < releaseSamples ? ease(remain/releaseSamples) : 1;
      mix[i] += earlyLevel * early[i] + envelope * tailLevel * norm * (output - bass);
    }
  }

  // Preserve the leading edge of each strike. A short detector gently
  // damps sustained high-frequency spray without blunting a metal click.
  const hp = Math.exp(-tau * 21 / rate);
  const k = Math.tan(Math.PI * Math.min(.4, 6200 / rate));
  const pole = k / (1 + k);
  const follow = 1 - Math.exp(-1 / (.004 * rate));
  const relax = 1 - Math.exp(-1 / (.023 * rate));
  const rise = 1 - Math.exp(-1 / (.0026 * rate));
  const release = 1 - Math.exp(-1 / (.058 * rate));
  const fade = Math.min(length, Math.max(3, Math.round(rate * .011)));
  const ceiling = 1.19 - .19 * drive;
  const pre = (1.21 + 1.19 * drive) / ceiling;
  const blend = .69 * Math.min(1, rate / 44100);
  let oldX = 0, oldY = 0, peak = 0, level = 0, brightness = 0, state = 0;
  let prev = 0, prevRoot = 1;
  for (let i = 0; i < length; ++i) {
    const x = mix[i], y = x - oldX + hp * oldY;
    oldX = x;
    oldY = y;
    const delta = (y - state) * pole;
    const treble = y - (state + delta);
    state += 2 * delta;
    const amount = Math.abs(treble);
    brightness += (amount - brightness) * (amount > brightness ? follow : relax);
    const soft = Math.max(0, brightness - .014);
    const body = y - treble * (.37 * soft / (.038 + soft));
    const amp = Math.abs(body);
    level += (amp - level) * (amp > level ? rise : release);
    const reduction = 1 / Math.sqrt(1 + 3.15 * level * level);
    const v = body * pre * reduction;
    // Integrate the saturator x/sqrt(1+x²) between adjacent samples.
    // The rationalized antiderivative stays stable at constant input.
    const root = Math.sqrt(1 + v * v);
    const smooth = (v + prev) / (root + prevRoot);
    const value = ceiling * (blend * smooth + (1 - blend) * v / root);
    prev = v;
    prevRoot = root;
    const fadeOut = i < length - fade ? 1 :
      .5 - .5 * Math.cos(Math.PI * (length - 1 - i) / Math.max(1, fade - 1));
    mix[i] = value * fadeOut;
    peak = Math.max(peak, Math.abs(mix[i]));
  }
  // Never lift a quiet effect or amplify a noise floor.
  if (peak > .92) {
    const scale = .92 / peak;
    for (let i = 0; i < length; ++i) mix[i] *= scale;
  }
  return mix;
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
    '  const synth = ' + render.toString() + ';',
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

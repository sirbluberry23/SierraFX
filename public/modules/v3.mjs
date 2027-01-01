/**
 * SierraFX V3. Original deterministic one-shot synthesis, independent of the DOM.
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
  const commonPace = (1 + ((seed | 0) === 1 ? 0 : 0.028 * global())) * 2 ** (-0.27 * tight);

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
    // Align a body with its attack on seed 1, and keep related layers together
    // when the performer changes speed. Never move a late hit past the clip.
    const time = start * commonPace;
    random(); // Keep each layer's variation stream independent of timing.
    const drift = varied ? -Math.min(start, 0.12) * speed + Math.min(0.0011, start * 0.08) * touch() : 0;
    const offset = Math.max(0, Math.round(Math.min(time + drift, start + .86 * (patch.duration - start)) * rate));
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
    const pitch = (varied ? commonPitch : 1) * 2 ** ((isNoise ? 0.70 : 0.22) * hard +
      (varied ? 0.018 * random() : 0) + shift);
    const nominal = number(layer.frequency, isNoise ? 2400 : 500);
    const f0 = hz(nominal * pitch), f1 = hz(number(layer.endFrequency, nominal) * pitch);
    const ratio = Math.exp(Math.log(f1 / f0) / (total - 1));

    if (layer.kind === 'modal') {
      const body = new Float32Array(count);
      const glass = layer.material === 'glass', ceramic = layer.material === 'ceramic';
      const wood = layer.material === 'wood', stone = layer.material === 'stone';
      const plastic = layer.material === 'plastic', metal = !(wood || plastic || stone || ceramic || glass);
      const contact = stream(index + 513), flight = stream(index + 837);
      const heavy = 1 - ease(Math.log2(f0 / 105) / 3.35);
      const strike = 1 - ease((attack / rate - .005) / .024);
      const loose = ease((texture - .62) / .33) * ease((decay / rate - .08) / .19) * strike;
      const free = ease((q - 3.1) / 7.4) * (1 - .48 * texture);
      const sustainScale = (q / 4) ** .27 * decayScale *
        clamp(decay / (rate * decayScale * .21), .15, 5) ** .42;
      const intensity = 2 ** (.43 * hard + .24 * force);
      const cutoff = (glass ? 8200 : ceramic ? 5560 : wood ? 2300 : stone ? 3090 : plastic ? 3720 : 5770)
        * intensity / (1 + .43 * heavy + 51 * Math.min(attack / rate, .015));
      const edge = Math.min(rate * .30, cutoff * (.43 + .12 * ease((f0 - 400) / 1500)));
      const shell = clamp(195 + f0 * .61, 170, 1760);
      const position = .255 + .155 * contact();
      const modes = [];

      // Moving a strike away from a mode's antinode changes its level, not
      // its pitch. Damp high modes more heavily for a wider contact patch.
      function mode(f, amplitude, life, delay, rise, split = 0) {
        if (f < 22 || f >= .47 * rate) return;
        const shape = .62 + .49 * Math.abs(Math.sin(Math.PI * position * (modes.length + 1)));
        const level = amplitude * shape / Math.sqrt(1 + (f / cutoff) ** 3);
        const t60 = Math.min(decay, life * rate * sustainScale * (1 + .075 * contact()));
        modes.push([f, level, t60, delay, rise]);
        if (split) modes.push([f * (1 + split), .42 * level, .88 * t60, delay + .00016, rise]);
      }
      // Short, closely spaced body modes radiate a diffuse attack. Keep
      // their frequencies fixed across rebounds, with no trailing friction.
      function band(n, center, width, energy, life, delay, rise) {
        for (let j = 0; j < n; j++) {
          const u = (j + .5 + .34 * contact()) / n - .5;
          mode(center * 2 ** (width * u), energy * (1 + .25 * contact()) / Math.sqrt(n),
            life * (1 - .44 * u + .15 * contact()), delay * (1 + .68 * contact()), rise);
        }
      }

      if (glass || ceramic) {
        // Paired bending modes in a thin rim beat gently. Porcelain carries
        // more energy into its base and loses the upper modes sooner.
        const ratios = glass ? [1, 2.31, 3.86, 5.64, 7.77, 10.37]
                             : [1, 1.49, 2.18, 2.87, 3.53, 4.38, 5.83, 7.41];
        const life = glass ? .344 + .345 * free : .173 + .138 * free;
        ratios.forEach((m, j) => mode(f0 * m, (glass ? .53 : .39) / m ** (glass ? .64 : .48),
          life * (1 - .24 * texture) / (1 + j * (glass ? .23 : .38)),
          .00008 * j, .58, j < 2 ? (glass ? .0031 : .0093) * (1 + .32 * j) : 0));
        band(7, shell * .77, 1.58, glass ? .23 : .51, .046, .00074, .93);
        band(10, edge, 1.74, glass ? .45 : .58, .031, .00027, .44);
        if (ceramic) {
          band(5, f0 * .68, .85, .39, .068, .0012, 1.1);
          mode(.74 * f0, .21, .095, .00091, .74);
        }
      } else if (wood) {
        // A wooden block bends along and across the grain. Quickly damp
        // the upper modes so the hollow knock outlasts the striker.
        [1, 1.61, 2.756, 4.37, 5.41, 7.6].forEach((m, j) =>
          mode(f0 * m, (j === 1 ? .36 : .53) / Math.sqrt(m),
            (.087 + .026 * free + .023 * heavy) / (1 + .48 * j), .00044, .76));
        band(8, f0 * .78, 1.25, .47, .075, .0014, 1.1);
        band(9, shell * 1.59, 1.91, .56, .042, .00073, .71);
        band(7, edge * 1.34, 1.5, .35, .016, .00022, .34);
      } else if (plastic) {
        // Thin walls flex after a dry edge snap. A short falling pitch in
        // the first two modes represents relaxation of the bent shell.
        mode(clamp(f0 * .63, 124, 1090), .29, .044, .0016, 1.28);
        mode(f0, .38, .050, .001, .83);
        band(6, shell, 1.32, .35, .033, .0014, .83);
        band(8, clamp(f0 * 1.84, 492, 2520), 1.04, .54, .034, .00064, .56);
        band(11, edge * 1.56, 1.38, .76, .015, .00024, .25);
      } else if (stone) {
        // Many overlapping short modes approximate an irregular mineral
        // surface. A few higher modes carry the sound of the facing edge.
        band(11, f0, 1.39, .54 + .23 * heavy, .062, .00098, .92);
        band(13, shell * 1.25, 2.32, .66, .044, .0007, .56);
        band(12, edge * .89, 1.73, .60, .024, .00026, .37);
        band(7, edge * 1.64, 1.36, .19 + .17 * texture, .015, .00034, .25);
      } else {
        // A loaded steel assembly has a broad initial clack and a few
        // frame modes. Only a free plate should keep a bright, long ring.
        const life = .177 + .208 * free + .028 * heavy;
        [1, 1.59, 2.684, 3.92, 5.71, 8.83].forEach((m, j) =>
          mode(f0 * m, (.277 + .19 * free) / m ** .38, life / (1 + .34 * j),
            .00045, .64, j < 2 ? .0067 : 0));
        band(9, f0 * .94, 1.11, .28 + .32 * heavy, .136, .00097, .77);
        band(11, shell, 2.17, .51 + .18 * heavy, .082, .00083, .6);
        band(12, edge * .71, 2.32, .59 - .14 * heavy, .054, .00038, .37);
        band(8, edge * 1.53, 1.6, .37, .025, .00024, .28);
        band(5, edge * .93, 1.49, .18 + .19 * free, .094 + .072 * free, .00061, .48);
      }

      // A single smooth bipolar pressure pulse avoids a white-noise spike.
      // Its width follows contact compliance. A tiny scatter component
      // lasts only for the duration of the contact, even on rough surfaces.
      function hit(at, strength, repeat = false) {
        if (at >= count || strength < .018) return;
        const pressure = repeat ? .50 + .46 * Math.sqrt(strength) : 1;
        const center = edge * pressure * (.84 + .08 * contact());
        const width = Math.max(6, Math.round(rate * 1.19 / center));
        const point = strike * strength * (glass ? .40 : stone ? .43 : plastic ? .77 : wood ? .48 : .62);
        for (let j = 1; j < width && at + j < count; j++) {
          const x = 2 * j / width - 1, shape = 1 - x * x;
          body[at + j] -= 3.49 * point * x * shape * shape;
        }
        if (point > 0) {
          burst(body, at, point * (.08 + (stone ? .32 : .14) * texture),
            .27 * center, Math.min(.37 * rate, center * 1.64), rate * (.0022 + .0019 * heavy), random);
        }
        const pitch = ratio ** at;
        for (let j = 0; j < modes.length; j++) {
          const [f, level, life, delay, up] = modes[j];
          if (repeat && j > 2 && contact() > -.34 + .83 * strength) continue;
          const t60 = repeat ? life * (.36 + .56 * strength) : life;
          const start = at + Math.round(rate * delay);
          const fast = Math.min(t60 * .2, (repeat ? rate * .00043 : attack) * up);
          const rise = Math.max(2, Math.round(strike * fast + (1 - strike) * (attack - rate * delay)));
          const amp = strength * level * (repeat ? pressure ** (f / cutoff) * (1 + .17 * contact()) : 1);
          const bend = plastic && j < 2 ? Math.exp(-6.7 / rate) : 1;
          resonator(body, start, f * pitch, amp, rise, t60, random, bend * ratio);
        }
      }
      hit(0, 1);
      const mass = (1 - ease((f0 - 88) / 213)) * strike * (metal ? 1 : stone ? .64 : wood ? .45 : 0);
      if (mass > 0) {
        // A heavy impact sends energy into a wider panel or floor a few
        // milliseconds later. Keep this short and centred on the body.
        const base = clamp(.84 * f0, 47, 142);
        for (let j = 0; j < 12; j++) {
          const f = base * 2 ** (-.53 + (j + .22 * contact()) * .207);
          const delay = Math.round(rate * (.0072 + .0054 * contact()));
          const life = Math.min(decay, rate * sustainScale * (.14 + .029 * contact()));
          resonator(body, delay, f, mass * (.35 - .014 * j), .0028 * rate, life, random, ratio);
        }
      }
      if (strike > 0) {
        // A compliant switch returns once. Loose pieces bounce with
        // shortening flight times and progressively softer contacts.
        const tap = (plastic ? .010 : .0052 + .004 * heavy) * rate * (1 + .21 * flight());
        const spring = plastic ? .43 : stone ? .18 : glass ? .052 : wood ? .092 : .14;
        hit(Math.round(tap), spring * strike * (.57 + .71 * texture) * (1 + .22 * flight()), true);
        if (loose > .01) {
          const loss = stone ? .56 : wood ? .60 : plastic ? .65 : .72;
          let gap = Math.min(.112 * rate, decay * .24) * (.78 + .13 * flight());
          let at = tap + gap, energy = loose * (.65 + .08 * flight());
          for (let j = 0; j < 7 && at < decay * .85 && energy > .032; j++) {
            hit(Math.round(at), energy, true);
            gap *= loss * (1 + .08 * flight());
            at += Math.max(.003 * rate, gap);
            energy *= loss * (1 + .09 * flight());
          }
        }
      }

      // A short RMS estimate holds the perceived impact level steady
      // across mode counts. Keep the macro gain and long-attack envelope.
      const window = Math.max(4, Math.round(.004 * rate));
      let sum = 0, power = 0;
      for (let i = 0; i < count; i++) {
        sum += body[i] * body[i];
        if (i >= window) sum -= body[i - window] * body[i - window];
        power = Math.max(power, sum);
      }
      const norm = gain * (.398 + .197 * heavy + .16 * mass) / Math.max(.17, Math.sqrt(power / window));
      for (let i = 0; i < count; i++) {
        const onset = i < attack ? ease(i / attack) : 1;
        const gate = Math.min(1, (total - 1 - i) / Math.max(ramp, .08 * decay));
        mix[offset + i] += body[i] * norm * gate * (strike + (1 - strike) * onset);
      }
    } else if (isNoise && layer.motion === 'water') {
      // Impact ripple followed by the rising pitch of a shrinking air bubble.
      // Each droplet owns its own damped cavity, derived from the water layer's
      // centre frequency. Texture adds sparse satellites, then a dense shower.
      const drops = stream(index+1350), spray = stream(index+1410);
      const tint = layer.material === 'brown' ? .72 : layer.material === 'white' ? 1.28 : 1;
      const density = texture * texture;
      const water = new Float32Array(count);
      let pos = 0;
      for (let j=0; j<384 && pos<count; j++) {
        const u = Math.max(0, (pos-attack)/decay);
        const base = f0 * (f1/f0) ** Math.min(1, u * 1.75);
        const frequency = clamp(base * tint * 2**(drops()*(j ? .44 : .028)), 75, rate*.32);
        const mass = clamp(Math.sqrt(630 / frequency), .46, 1.67);
        const weight = j ? (.39 + .31*drops()) * Math.exp(-4.8*u*u) : 1;
        const pressure = weight * (.48 + .05*drops());
        const life = Math.min(rate * (.026 + .029*Math.sqrt(q)) * mass * (1 + .10*drops()), count-pos);
        const opening = Math.max(3, Math.round(Math.min(rate*.0014*mass, life*.13)));
        const t = Math.max(2, rate*.007*mass);
        const sweep = clamp((j ? .16 : .21) + .21*texture + .10*drops() +
          .30*Math.log2(f1/f0), -.22, .62);
        const rise = 1 - Math.exp(-1 / t);
        let angle=0, radius=1, glide=1;
        const damping = Math.exp(-log1000/Math.max(1,life));
        for (let k=0; k<life; k++) {
          const freq = frequency*(1 + sweep*(1-glide));
          angle += tau * Math.min(freq,rate*.435)/rate;
          radius *= damping;
          water[pos+k] += pressure * radius * (k<opening ? ease(k/opening) : 1) * Math.sin(angle);
          glide *= 1-rise;
        }
        // Lower surface displacement and a very short rim tick arrive together.
        resonator(water,pos,frequency*.43,.27*pressure,opening*1.8,life*1.24,spray);
        resonator(water,pos,frequency*2.27,.20*pressure,opening*.7,life*.51,spray);
        burst(water,pos,pressure*.105,frequency*.44,frequency*4.1,rate*.008,spray);
        if (texture<.10) break;
        pos += Math.max(1,Math.round(rate*(.55+.44*drops())/(1+67*density)));
        if (pos>attack+.87*decay) break;
      }
      const fadeIn = Math.min(attack,rate*.0012);
      for (let i=0;i<count;i++) {
        const swell = i<attack ? .72+.28*ease(i/attack) : 1;
        mix[offset+i] += gain * water[i] * swell * (i<fadeIn ? ease(i/fadeIn) : 1) *
          Math.min(1,(total-1-i)/ramp);
      }
    } else if (isNoise) {
      // Friction and moving parts are opt-in. An unlabelled noise impact
      // follows its own attack and decay without adding a trail of scratches.
      const mode = layer.motion;
      const gravel = mode === 'gravel', cloth = mode === 'cloth', scrape = mode === 'scrape';
      const air = mode === 'air', wind = mode === 'wind', motor = mode === 'motor';
      const brown = layer.material === 'brown', pink = layer.material === 'pink';
      const colour = brown ? 0.74 : pink ? 1 : 1.22;
      const center = Math.sqrt(f0 * f1);
      const samples = s => Math.max(1, Math.round(s * rate));
      // Keep the gesture, contact timing and individual impacts independent.
      const gestureNoise = stream(4000 + index), events = stream(4100 + index);
      const impacts = stream(4200 + index), shapes = stream(4300 + index);
      const flow = stream(4400 + index);
      const contacts = gravel || scrape ? new Float32Array(count) : null;

      if (gravel) {
        // The sole compresses a pocket of stones, rolls its weight forward,
        // then releases smaller chips. Each chip has a different body and edge.
        const grit = texture * texture;
        let at = Math.min(Math.round(attack * 0.52), samples(0.008));
        while (at < count) {
          const u = Math.max(0, (at - attack) / decay);
          const transfer = 1 - 0.47 * Math.sin(Math.PI * Math.min(u / 0.34, 1)) ** 2;
          const load = transfer * (0.95 + 0.29 * events());
          const anchor = f0 * ratio ** at * colour;
          const pieces = 1 + Math.floor(0.46 + grit * (2.8 + 1.36 * events()));
          for (let j = 0; j < pieces; j++) {
            const pos = at + (j ? samples((1 + shapes()) * 0.009) : 0);
            if (pos >= count) continue;
            const size = shapes() + (j ? -0.28 : 0.19) - 0.48 * u;
            const pitch = clamp(anchor * 2 ** (-0.93 * size), 205, Math.min(4840, rate * 0.23));
            const mass = load * (j ? 0.54 : 1) * (1 + 0.46 * shapes()) * (1 + 0.21 * size);
            const life = rate * (0.023 + 0.005 * size + 0.004 * shapes()) * (0.85 + 0.17 * Math.sqrt(q));
            const rise = samples(0.00028 + 0.00009 * size);
            burst(contacts, pos, 0.29 * mass, pitch * 0.32, 850 + pitch * 1.64, life * 0.26, impacts);
            resonator(contacts, pos, pitch, 0.46 * mass, rise, life, impacts);
            resonator(contacts, pos, pitch * (1.71 + 0.22 * shapes()), 0.39 * mass, rise, life * 0.81, impacts);
            resonator(contacts, pos, pitch * (2.83 + 0.31 * shapes()), 0.32 * mass, rise, life * 0.51, impacts);
            if (!j) {
              // Loaded bed, then a much lighter return of the same pebble.
              resonator(contacts, pos, clamp(0.34 * pitch, 104, 480), (0.25 + 0.08 * grit) * mass,
                samples(0.0013), life * 1.54, impacts);
              if (shapes() < 0.38) {
                const skip = pos + samples(0.021 + 0.01 * shapes());
                resonator(contacts, skip, pitch * 1.05, 0.25 * mass, rise, life * 0.64, impacts);
                burst(contacts, skip, 0.11 * mass, 460, pitch * 1.8, life * 0.24, impacts);
              }
            }
          }
          at += samples((0.038 - 0.026 * texture) * (1 + 1.8 * u * u) * (1 + 0.53 * events()));
        }
      } else if (scrape) {
        // Load builds in patches. A slip flexes the guide briefly, then
        // loses energy before the next patch instead of chattering nonstop.
        const guide = clamp(center * colour, 160, Math.min(rate * 0.19, 1850));
        let at = Math.min(Math.round(attack * 0.48), samples(0.014));
        while (at < count) {
          const pressure = (0.16 + 0.84 * texture) * (0.7 + 0.47 * events());
          const length = rate * (0.052 + 0.008 * Math.sqrt(q) + 0.019 * events());
          const pitch = guide * (1 + 0.016 * events());
          for (const h of [0.93, 1.69, 2.93, 4.68]) {
            const rise = samples(0.0016 + 0.00098 * shapes());
            resonator(contacts, at, pitch * h, pressure * (0.44 + 0.24 * shapes()) / Math.sqrt(h),
              rise, length / (1 + 0.24 * h), impacts);
          }
          at += samples((0.077 - 0.049 * texture) * (1 + 0.53 * events()));
        }
      }

      // Smooth, irregular control points for pressure, folds and rotating
      // load. Interpolate the filter tuning between short control blocks.
      const block = samples(0.00068);
      const period = wind ? 0.27 : air ? 0.067 : cloth ? 0.052 : motor ? 0.085 : 0.035;
      const tilt = wind ? 0.28 : cloth ? 0.32 : motor ? 0.028 : air ? 0.13 : 0.07;
      const curve = wind ? 6.5 : motor ? 5.7 : scrape ? 3.6 : gravel ? 3.3 : cloth ? 2.9 : air ? 1.54 : 1.21;
      const release = wind || motor ? 0.86 : cloth || gravel || scrape ? 0.76 : 0.57;
      const sweep = Math.log(f1 / f0) / (attack + decay * release);
      const k = 1 / (wind ? 0.63 + q * 1.28 : q);
      const whistle = ease((q - 1) / 6);
      const blend = brown ? 0.29 : pink ? 0.66 : 0.94;
      const lowMix = Math.sqrt(1 - blend * blend);
      const depthCut = clamp(0.21 * center + (motor ? 135 : 38), 48, wind ? 370 : 820);
      const a = 1 - Math.exp(-tau * depthCut / rate);
      // RMS normalization of two cascaded one-pole pressure filters.
      const pressureScale = Math.sqrt((2 - a) ** 3 / (a * (1 + (1 - a) ** 2)));
      const edge = motor ? 3300 : cloth ? 1680 + 0.7 * center : wind ? 1900 + 0.53 * center
        : scrape ? 2100 + 1.45 * center : gravel ? 5400 + center : 3800 + 1.8 * center;
      const pole = 1 - Math.exp(-tau * Math.min(14500, edge * colour, 0.43 * rate) / rate);
      const level = gain * (1 + 0.12 * hard);
      let from = 0, to = gestureNoise(), next = 0, first = 0;
      let g = Math.tan(Math.PI * hz(f0 * colour) / rate), delta = 0;
      let shaft = 0, load = 0, speed = 0, change = 0;
      let s1 = 0, s2 = 0, p1 = 0, p2 = 0, near = 0, far = 0;
      for (let i = 0; i < count; i++) {
        if (i >= next) {
          first = i;
          next = i + samples(period * (1 + 0.58 * gestureNoise()));
          from = to;
          // A gust alternates between acceleration and a lull, even when
          // nearby random control points would otherwise give a flat wind.
          to = wind ? (from > 0 ? -1 : 1) * (0.65 + 0.35 * gestureNoise()) : gestureNoise();
        }
        const gesture = from + (to - from) * ease((i - first) / (next - first));
        const u = Math.max(0, (i - attack) / decay);
        if (i % block === 0) {
          const f = f0 * Math.exp(Math.min(i + block, attack + decay * release) * sweep);
          const target = hz(f * colour * (1 + tilt * texture * gesture));
          delta = (Math.tan(Math.PI * target / rate) - g) / block;
          if (motor) {
            const rpm = Math.min(f, 670, rate * 0.059) * (1 + 0.021 * gesture * texture);
            change = (tau * rpm / rate - speed) / block;
          }
        }
        g += delta;
        const input = 1.7320508075688772 * random();
        const a1 = 1 / (1 + g * (g + k)), a2 = g * a1;
        const bp = a1 * s1 + a2 * (input - s2);
        const lp = s2 + g * bp;
        s1 = 2 * bp - s1;
        s2 = 2 * lp - s2;
        const scale = Math.sqrt(k / a2);
        const band = bp * scale, low = lp * scale / Math.sqrt(1 + g * k);
        const tone = low * lowMix + band * blend;
        p1 += a * (1.7320508075688772 * flow() - p1);
        p2 += a * (p1 - p2);
        const pressure = p2 * pressureScale;
        const motion = texture * gesture;
        let dry;
        if (motor) {
          // The shaft, pinion and uneven tooth loading share one clock.
          // Damped casing movement replaces broadband commutator spray.
          speed += change;
          load += speed * 0.124;
          const bearing = Math.sin(load);
          shaft += speed * (1 + 0.006 * bearing * texture);
          const flex = (0.08 + 0.31 * texture) * bearing;
          const body = 0.136 * Math.sin(shaft + flex) + 0.081 * Math.sin(2 * shaft - flex);
          const gear = (0.054 + 0.075 * texture) * Math.sin(4.77 * shaft + 2.7 * flex);
          dry = (body + gear + 0.046 * Math.sin(3 * shaft + 2 * flex)) * (1 + 0.13 * motion) + (0.057 + 0.038 * texture) * tone + 0.044 * pressure;
        } else if (wind) {
          const gust = 0.92 + 0.54 * motion;
          dry = gust * (0.115 * pressure + 0.117 * tone + (0.025 + 0.14 * whistle) * band);
        } else if (air) {
          const vent = 1 - ease(u / 0.64);
          dry = (1 + 0.17 * motion) * ((0.138 + 0.086 * vent) * tone + (0.089 - 0.035 * vent) * pressure);
        } else if (cloth) {
          // A slow fold changes the rubbing level while the weave shifts
          // between softer fabric pressure and higher band-limited fibers.
          dry = (0.127 * tone + 0.058 * pressure + (0.044 + 0.039 * motion) * band) * (1 + 0.76 * motion);
        } else if (scrape) {
          dry = (0.072 * tone + 0.051 * band + 0.03 * pressure) * (1 + 0.63 * motion) + 0.72 * contacts[i];
        } else if (gravel) {
          dry = 0.71 * contacts[i] + (0.018 * tone + 0.037 * pressure) * (1 + 0.62 * motion);
        } else {
          dry = (0.255 * tone + 0.063 * pressure) * (1 + 0.31 * motion);
        }
        near += pole * (dry - near);
        far += pole * (near - far);
        const env = i < attack ? ease(i / attack) : Math.exp(-log1000 * u ** curve);
        mix[offset + i] += far * level * env * Math.min(1, (total - 1 - i) / ramp);
      }
    } else if (layer.kind === 'fm') {
      // Continuous phase and band-limited sidebands. A plain chirp never
      // turns into a machine just because it lasts longer than a click.
      const motor = layer.motion === 'motor', pure = layer.motion === 'tone';
      const push = pure || motor ? 0 : ease((460-f0)/330) * (1-ease((attack/rate-.009)/.03));
      const ratioMod = 1.4142 + .37*texture + .006*random();
      const reach = pure ? .64 : motor ? .83 : .36;
      const motion = Math.exp(Math.log(f1/f0)/Math.max(1,attack+decay*reach));
      const roughness = texture*texture;
      const modulation = (pure ? .31 : 1.43) * roughness * (1+.4*hard);
      const fall = Math.exp(-6.1 * Math.sqrt(2/q) / decay);
      const edge = rate * .46, slope = rate * .086;
      const dt = tau/rate;
      const wobbleRate = dt * (4.8 + 1.1*touch());
      const tension = touch()*Math.PI;
      const housing = motor ? 0 : .17*push;
      let phase=0, mod=0, speed=f0, excitation=1, rotation=0;
      for(let i=0;i<count;i++) {
        const fade = Math.min(1, (total-1-i)/ramp);
        const u = i<attack ? 0 : (i-attack)/decay;
        const rise = i<attack ? ease(i/attack) : 1;
        let value;
        if(motor) {
          const rpm=Math.min(speed, .068*rate);
          const load = Math.sin(i*wobbleRate+tension)+.37*Math.sin(1.84*i*wobbleRate-.2);
          rotation += rpm * .126 * dt;
          phase += dt*rpm*(1+(.002+.005*texture)*load+.0026*Math.sin(rotation));
          const flux = (.045+.28*texture)*Math.sin(rotation+.24*load);
          const core = .445*Math.sin(phase+flux)+.196*Math.sin(2*phase-.18*load)
            +(.056+.075*texture)*Math.sin(4.76*phase-.23*Math.sin(rotation));
          value = core * (.95 + .047*load) * rise * Math.exp(-log1000*u**4.2);
        } else {
          const guard = ease((edge-speed*(1+ratioMod))/slope);
          const index = Math.min(modulation*(.04+.96*excitation),
            Math.max(0,(edge/speed-1)/ratioMod-.8)) * guard;
          phase += dt*speed;
          mod += dt*speed*ratioMod;
          const oscillation = Math.sin(phase+index*Math.sin(mod));
          // The chassis is struck once with a brief, rapidly detuning mode.
          const flex = housing * Math.sin(phase*1.64 + .24*excitation) * excitation;
          const contour = pure ? 1.24+.38*Math.min(1,attack/decay*4) : 1+.46*Math.min(1,attack/decay*5);
          value = ((.68-.12*push)*oscillation+flex)*rise*Math.exp(-log1000*u**contour);
          if(i>=attack) excitation*=fall;
        }
        mix[offset+i] += gain*value*fade;
        if(i<attack+decay*reach) speed*=motion;
      }
    }
  }
  patch.layers.forEach(layer);

  // Optional user recording. The same portable signed-PCM decoder is
  // used for the preview and final WAV. All layers share the room and bus.
  if (patch.sample && patch.sample.pcm) {
    const sample = patch.sample;
    const bytes = atob(sample.pcm);
    const frames = Math.floor(bytes.length / 2);
    const pcm = new Float32Array(frames);
    const speed = clamp(number(sample.speed, 1), 0.4, 2) * (varied ? 1 + 0.026 * force : 1);
    const inputRate = clamp(number(sample.rate, 22050), 1000, 192000) * speed;
    const step = inputRate / rate;
    // A two-pole Butterworth low-pass precedes resampling. Its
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
    // Windowed sinc, precalculated at fractional sample positions. A speed
    // change should not bring the recording's image band into the mix.
    const phases = 128, width = 16, half = width / 2;
    const kernel = new Float32Array(phases*width);
    const limit = Math.min(1,1/step);
    for (let p=0;p<phases;p++) {
      let total = 0;
      for (let k=0;k<width;k++) {
        const x = k-(half-1)-p/phases;
        const sinc = x === 0 ? limit : Math.sin(Math.PI*x*limit)/(Math.PI*x);
        const w = sinc*(.42+.5*Math.cos(Math.PI*x/half)+.08*Math.cos(tau*x/half));
        kernel[p*width+k] = w;
        total += w;
      }
      for (let k=0;k<width;k++) kernel[p*width+k] /= total;
    }
    const pad = new Float32Array(frames + width);
    pad.set(pcm,half-1);
    const edge = Math.max(1,Math.min(rate*.002,frames/step*.05));
    for (let i = 0; i < length; i++) {
      const pos = i * step, j = Math.floor(pos);
      if (j >= frames) break;
      const base = Math.floor((pos-j)*phases)*width;
      let sample = 0;
      for(let k=0;k<width;k++) sample+=pad[j+k]*kernel[base+k];
      mix[i] += gain*sample*ease((frames-1-pos)/(step*edge));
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
    const rt = .125 + 1.80 * wet ** 1.66;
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
    const tailLevel = (.52 + .29 * wet) * wet;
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
  const ceiling = 1.33 - .33 * drive;
  const pre = (1.19 + .94 * drive) / ceiling;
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
    const reduction = 1 / Math.sqrt(1 + 2.38 * level * level);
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

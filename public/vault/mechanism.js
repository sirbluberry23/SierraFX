(() => {
  const get = id => document.getElementById(id);
  const panel = document.querySelector('main');
  const button = get('engage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const segments = Array.from({length: 22}, () => get('meter').appendChild(document.createElement('i')));
  let audio, seed = 0, busy = false;

  // The exported effect contains a click, a slide, and an impact around 480 ms.
  // Find the actual impact in this take so the picture follows the sound.
  function impactTime(samples, rate) {
    const first = Math.floor(.425 * rate), last = Math.floor(.535 * rate);
    let peak = 0;
    for (let i = first; i < last; i++) peak = Math.max(peak, Math.abs(samples[i]));
    for (let i = first; i < last; i++) if (Math.abs(samples[i]) > .5 * peak) return i / rate;
    return .48;
  }

  function pose(x, tilt = 0, kick = 0) {
    get('bolt').setAttribute('transform', 'translate(' + x + ' 0)');
    get('lever').setAttribute('transform', 'rotate(' + tilt + ' 252 182)');
    get('housing').setAttribute('transform', 'translate(' + kick + ' 0)');
  }

  function latch(locked) {
    panel.classList.toggle('locked', locked);
    get('status').textContent = locked ? 'Locked' : 'Unlocked';
  }

  function animate(source, started) {
    const {sampleRate: rate, duration} = source.buffer;
    const pcm = source.buffer.getChannelData(0);
    const impact = impactTime(pcm, rate);
    const replay = panel.classList.contains('locked');
    let hit = false, level = 0, previous = 0;
    latch(false);
    if (reduced.matches) pose(0);
    const deadline = performance.now() + (duration + 1.5) * 1000;

    function frame() {
      // Prefer the sample actually reaching the speakers over the rendering clock.
      const stamp = audio.getOutputTimestamp?.().contextTime;
      const now = stamp > 0 ? stamp : audio.currentTime - (audio.outputLatency || 0);
      const t = Math.max(0, now - started);
      if (t >= duration || performance.now() >= deadline) {
        if (t < duration) source.stop();
        source.disconnect();
        pose(192);
        if (!hit) latch(true);
        segments.forEach(seg => seg.classList.remove('on'));
        get('action').textContent = 'Latch again';
        ready();
        return;
      }
      if (!hit && t >= impact) {
        hit = true;
        latch(true);
        pose(192);
      }
      if (!reduced.matches) {
        const reset = Math.min(1, t / .132);
        const travel = Math.max(0, Math.min(1, (t - .17) / (impact - .17)));
        const x = replay && reset < 1 ? 1 - reset * reset * (3 - 2 * reset)
                                     : travel * travel * (1.32 - .32 * travel);
        const age = Math.max(0, t - impact);
        const recoil = Math.sin(101 * age) * Math.exp(-30 * age);
        pose(192 * x - 3 * recoil, -5 * Math.exp(-23 * t) * Math.sin(65 * t), 4 * recoil);

        level *= Math.exp(-8 * (t - previous));
        const end = Math.min(pcm.length, Math.ceil((t + .006) * rate));
        for (let i = Math.floor(previous * rate); i < end; i++) level = Math.max(level, Math.abs(pcm[i]));
        previous = t;
        const bars = segments.length * (1 + Math.log10(Math.max(1e-6, level)) / 2.4);
        segments.forEach((seg, i) => seg.classList.toggle('on', i < bars));
      }
      requestAnimationFrame(frame);
    }
    frame();
  }

  function ready() {
    button.setAttribute('aria-disabled', 'false');
    busy = false;
  }

  async function engage() {
    if (busy) return;
    busy = true;
    button.setAttribute('aria-disabled', 'true');
    get('error').hidden = true;
    let timer;
    try {
      // Create or unlock Web Audio inside the button gesture. Reuse it on every play.
      if (!audio || audio.state === 'closed') audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== 'running') {
        await Promise.race([audio.resume(), new Promise((_, reject) => { timer = setTimeout(reject, 2000); })]);
      }
      if (audio.state !== 'running') throw new Error();
      const source = playFoley(audio, ++seed);
      const started = audio.currentTime;
      get('seed').textContent = String(seed).padStart(2, '0');
      animate(source, started);
    } catch {
      get('error').textContent = typeof playFoley === 'function'
        ? 'Audio could not start. Allow sound in this browser and try again.'
        : 'Keep vault.js and try.html in the same folder, then reload this page.';
      get('error').hidden = false;
      ready();
    } finally {
      clearTimeout(timer);
    }
  }

  button.addEventListener('click', engage);
  document.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || ![' ', 'Enter'].includes(event.key)) return;
    if (event.target === button && !event.repeat) return;
    event.preventDefault();
    if (!event.repeat) button.click();
  });
})();

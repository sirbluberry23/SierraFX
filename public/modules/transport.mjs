// A single reusable Web Audio output for all audition buttons.
// Call warm() directly in the user gesture if rendering or decoding comes first.
const blocked='Audio could not start. Allow sound for this site and press Play again.';
const interrupted='Audio was interrupted. Press Play again.';

export function createTransport({onStart,onStop,onProgress,onError}={}) {
  let context=null, active=null, disposed=false, waking=null;
  let lastSound=-Infinity, cold=true, primer=null;
  const retiring=new Set();

  function releasePrimer() {
    if (!primer) return;
    primer.onended=null;
    primer.disconnect();
    primer=null;
  }

  function closeOutput() {
    releasePrimer();
    const ctx=context;
    context=null; waking=null; cold=true;
    if (ctx && ctx.state!=='closed') {
      try {ctx.close().catch(()=>{});} catch {}
    }
  }

  function warm() {
    if (disposed) return null;
    try {
      if (!context || context.state==='closed') {
        closeOutput();
        const Audio=globalThis.AudioContext || globalThis.webkitAudioContext;
        context=new Audio();
      }
      const ctx=context;
      // Resume inside the gesture, including WebKit's interrupted state.
      // A new gesture must be able to retry an earlier blocked resume.
      if (ctx.state!=='running') {
        cold=true;
        waking=Promise.resolve(ctx.resume()).then(()=>true,()=>false);
      }
      if (cold && !primer) {
        // Start one silent render quantum synchronously for WebKit unlock.
        // The actual effect is scheduled only after the context is running.
        const node=ctx.createBufferSource();
        node.buffer=ctx.createBuffer(1,128,ctx.sampleRate);
        node.connect(ctx.destination);
        node.onended=()=>{if (primer===node) releasePrimer();};
        primer=node;
        node.start();
      }
      return ctx;
    } catch {
      closeOutput();
      return null;
    }
  }

  function ready(job) {
    const ctx=job.ctx;
    return new Promise(resolve=>{
      function done(ok) {
        clearTimeout(timer);
        ctx.removeEventListener('statechange',changed);
        job.cancel=null;
        resolve(ok);
      }
      function changed() {
        if (ctx.state==='running') done(true);
        else if (ctx.state==='closed') done(false);
      }
      const timer=setTimeout(()=>done(false),1800);
      job.cancel=()=>done(false);
      ctx.addEventListener('statechange',changed);
      waking.then(ok=>{
        if (!job.cancel) return;
        if (!ok && ctx.state!=='running') done(false);
        else changed();
      });
      changed();
    });
  }

  function finish(job,manual=false) {
    if (!job || active!==job) return;
    active=null;
    job.cancel?.();
    if (job.frame!=null) cancelAnimationFrame(job.frame);
    clearInterval(job.watch);
    const {ctx,source,gain}=job;
    if (job.stateChange) ctx.removeEventListener('statechange',job.stateChange);
    if (source) {
      const cleanup=()=>{
        clearTimeout(job.retire);
        retiring.delete(cleanup);
        source.onended=null;
        source.disconnect();
        gain?.disconnect();
      };
      source.onended=null;
      const now=ctx.currentTime;
      if (manual && !disposed && ctx.state==='running' && now>job.start && now<job.end) {
        // Fade an already-playing sound over 5 ms. The next source starts
        // after this ramp. Pending starts can be disconnected immediately.
        try {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setTargetAtTime(0,now,.0009);
          source.onended=cleanup;
          source.stop(now+.005);
          retiring.add(cleanup);
          job.retire=setTimeout(cleanup,50);
        } catch {cleanup();}
      } else {
        if (manual) {try {source.stop();} catch {}}
        cleanup();
      }
      if (now>=job.start) lastSound=now;
    }
    onStop?.(job.index);
  }

  function stop() {finish(active,true);}

  function fail(job,message,recycle=false) {
    if (active!==job) return false;
    if (recycle && job.ctx===context) closeOutput();
    finish(job,true);
    onError?.(message);
    return false;
  }

  async function play(samples,index,offset=0,rate=44100) {
    if (disposed) return false;
    stop();
    const job=active={index};
    if (!samples?.length || !Number.isFinite(rate) || rate<=0 || !Number.isFinite(offset)) {
      return fail(job,'No playable audio. Choose another take.');
    }
    const ctx=job.ctx=warm();
    if (!ctx) return fail(job,blocked);
    try {
      if (ctx.state!=='running' && !await ready(job)) return fail(job,blocked,true);
      if (active!==job) return false;
      if (ctx.state!=='running') return fail(job,interrupted,true);
      const buffer=ctx.createBuffer(1,samples.length,rate);
      buffer.copyToChannel(samples,0);
      const src=job.source=ctx.createBufferSource();
      const gain=job.gain=ctx.createGain();
      src.buffer=buffer;
      src.connect(gain);
      gain.connect(ctx.destination);
      offset=Math.max(0,Math.min(offset,1-1/samples.length));
      const position=offset*buffer.duration;
      const remaining=buffer.duration-position;
      // Give cold hardware time to open its output before the first impact.
      const lead=cold || ctx.currentTime-lastSound>5 ? .075 : .012;
      const start=job.start=ctx.currentTime+lead;
      const end=job.end=start+remaining;
      const edge=Math.min(.002,remaining*.25);
      // Preserve the original transient at time zero. Seeking into a waveform
      // needs a short ramp, as does the end of an abruptly cropped reference.
      if (offset>0) {
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(1,start+edge);
      }
      gain.gain.setValueAtTime(1,end-edge);
      gain.gain.linearRampToValueAtTime(0,end);
      src.onended=()=>finish(job);
      job.stateChange=()=>{
        if (ctx.state!=='running') fail(job,interrupted);
      };
      ctx.addEventListener('statechange',job.stateChange);
      src.start(start,position);
      cold=false;
      // Detect a stalled device clock or missing ended event after a route
      // change. Never let an old callback tear down a newer sound.
      let previous=ctx.currentTime;
      job.watch=setInterval(()=>{
        if (active!==job) return;
        const now=ctx.currentTime;
        if (now>=end) finish(job);
        else if (now<=previous) fail(job,interrupted,true);
        previous=now;
      },1200);
      onStart?.(index);
      if (onProgress && index>=0) {
        const tick=()=>{
          if (active!==job) return;
          const elapsed=Math.max(0,ctx.currentTime-start);
          onProgress(index,Math.min(1,offset+elapsed/buffer.duration));
          if (active===job && ctx.currentTime<end) job.frame=requestAnimationFrame(tick);
        };
        tick();
      }
      return true;
    } catch {
      return fail(job,blocked,true);
    }
  }

  function destroy() {
    disposed=true;
    stop();
    for (const cleanup of retiring) cleanup();
    closeOutput();
  }

  return {warm,play,stop,destroy,get index(){return active?.index??-1;}};
}

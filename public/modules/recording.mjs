// Session recordings contain mono, signed, little-endian PCM without a WAV header.
const RATE=22050;
const MAX_FRAMES=5*RATE;
const MAX_BASE64=4*Math.ceil(MAX_FRAMES*2/3);
const HEADROOM=10**(-1/20);
const quiet='The recording is too quiet. Move closer to the microphone and record again.';

function encodePcm(samples,peak) {
  const bytes=new Uint8Array(samples.length*2);
  const data=new DataView(bytes.buffer);
  for (let i=0;i<samples.length;i++) {
    const value=samples[i]/peak*HEADROOM;
    data.setInt16(i*2,Math.round(value*(value<0?32768:32767)),true);
  }
  let raw='';
  for (let i=0;i<bytes.length;i+=8192) {
    raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  }
  return btoa(raw);
}

export function prepareRecording(samples,rate=RATE) {
  if (!(samples instanceof Float32Array) || rate!==RATE) {
    throw Error('Use mono audio decoded at 22,050 Hz.');
  }
  if (samples.length>MAX_FRAMES) throw Error('Use a recording of five seconds or less.');
  if (!samples.length) throw Error('The recording is empty. Try recording again.');

  let low=Infinity,high=-Infinity;
  let edgeLow=Infinity,edgeHigh=-Infinity;
  const edge=Math.round(.01*RATE);
  for (let i=0;i<samples.length;i++) {
    const x=samples[i];
    if (!Number.isFinite(x)) throw Error('The audio contains invalid samples. Try another recording.');
    low=Math.min(low,x);
    high=Math.max(high,x);
    if (i<edge || i>=samples.length-edge) {
      edgeLow=Math.min(edgeLow,x);
      edgeHigh=Math.max(edgeHigh,x);
    }
  }
  // Remove a stable DC bias when both ends share a quiet baseline.
  const baseline=edgeHigh-edgeLow<.001 ? (edgeHigh+edgeLow)*.5 : 0;
  const peak=Math.max(Math.abs(high-baseline),Math.abs(low-baseline));
  if (peak<.001 || high-low<.001) throw Error(quiet);
  const threshold=Math.max(.0002,peak*.003);
  let first=0,last=samples.length-1;
  while (first<=last && Math.abs(samples[first]-baseline)<threshold) first++;
  while (last>=first && Math.abs(samples[last]-baseline)<threshold) last--;
  if (first>last) throw Error(quiet);

  // Leave 10 ms before the attack and 24 ms after the last audible tail.
  // An isolated impact right on a buffer edge needs a guard sample so the
  // de-click window cannot erase it entirely.
  const start=Math.max(0,first-edge);
  const end=Math.min(samples.length,last+1+Math.round(.024*RATE));
  const prefix=first===0 && end-start<MAX_FRAMES ? 1 : 0;
  const suffix=last===samples.length-1 && end-start+prefix<MAX_FRAMES ? 1 : 0;
  const trimmed=new Float64Array(prefix+end-start+suffix);
  const fade=Math.min(Math.round(.0015*RATE),(trimmed.length-1)/2);
  let afterFade=0;
  for (let i=start;i<end;i++) {
    const j=i-start+prefix;
    const distance=Math.min(j,trimmed.length-1-j);
    const gain=distance<fade ? .5-.5*Math.cos(Math.PI*distance/fade) : 1;
    const x=(samples[i]-baseline)*gain;
    trimmed[j]=x;
    afterFade=Math.max(afterFade,Math.abs(x));
  }
  if (!afterFade) throw Error(quiet);
  return {pcm:encodePcm(trimmed,afterFade),rate:RATE,gain:.75,speed:1,cutoff:10000};
}

function invalid() {
  throw Error('The session recording is invalid. Open an intact SierraFX session.');
}

function readFrames(pcm) {
  if (typeof pcm!=='string' || !pcm.length || pcm.length>MAX_BASE64 || pcm.length%4) invalid();
  let binary;
  try {binary=atob(pcm);} catch {invalid();}
  // atob accepts whitespace and non-canonical padding. Verify the exact
  // encoding and whole 16-bit frames before the renderer consumes it.
  if (!binary.length || binary.length%2 || binary.length>MAX_FRAMES*2 || btoa(binary)!==pcm) invalid();
  return binary.length/2;
}

export function validateRecording(s) {
  if (!s || typeof s!=='object' || Array.isArray(s)) invalid();
  const {pcm,rate,gain,speed,cutoff}=s;
  const inRange=(v,lo,hi)=>Number.isFinite(v) && v>=lo && v<=hi;
  if (rate!==RATE || !inRange(gain,0,1) || !inRange(speed,.4,2) || !inRange(cutoff,100,10000)) invalid();
  readFrames(pcm);
  return {pcm,rate:RATE,gain,speed,cutoff};
}

export function recordingDuration(s) {
  if (s==null) return 0;
  if (s.rate!==RATE) invalid();
  return readFrames(s.pcm)/RATE;
}

// Package the exact start-aligned, de-clicked PCM that will be layered.
// The model needs the same time origin and source level as the renderer.
export function recordingWav(sample) {
  const {pcm,rate}=validateRecording(sample);
  const body=atob(pcm);
  const bytes=new Uint8Array(44+body.length);
  const view=new DataView(bytes.buffer);
  function tag(n,s){for(let i=0;i<4;i++)bytes[n+i]=s.charCodeAt(i)}
  tag(0,'RIFF');view.setUint32(4,bytes.byteLength-8,true);
  tag(8,'WAVE');tag(12,'fmt ');view.setUint32(16,16,true);
  view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);
  view.setUint16(32,2,true);view.setUint16(34,16,true);
  tag(36,'data');view.setUint32(40,body.length,true);
  for(let i=0;i<body.length;i++)bytes[i+44]=body.charCodeAt(i);
  return bytes;
}

export function sampleLength(s,originalDuration) {
  return Math.min(5, Math.max(originalDuration,recordingDuration(s)/s.speed));
}

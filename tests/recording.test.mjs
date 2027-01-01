import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareRecording,validateRecording,recordingDuration} from '../public/modules/recording.mjs';

const rate=22050;
function decode(recording) {
  const bytes=Buffer.from(recording.pcm,'base64');
  return Int16Array.from({length:bytes.length/2},(_,i)=>bytes.readInt16LE(2*i));
}
function impulse() {
  const input=new Float32Array(rate);
  input[7000]=.25;
  input[7001]=-.125;
  return input;
}

test('trims both ends, preserves timing margins, normalizes signed raw PCM and leaves input intact',()=>{
  const samples=impulse(), before=samples.slice();
  const out=prepareRecording(samples);
  assert.deepEqual(samples,before);
  assert.deepEqual(out,{pcm:out.pcm,rate,gain:.75,speed:1,cutoff:10000});
  const pcm=decode(out);
  const first=Math.round(.010*rate);
  assert.equal(pcm.length,first+2+Math.round(.024*rate));
  assert.ok(pcm.slice(0,first).every(x=>x===0));
  assert.equal(pcm[first],Math.round(32767*10**(-1/20)));
  assert.equal(pcm[first+1],Math.round(-16384*10**(-1/20)));
  assert.ok(pcm.slice(first+2).every(x=>x===0));
  assert.equal(recordingDuration(out),pcm.length/rate);
  assert.equal(recordingDuration({...out,speed:2}),recordingDuration(out));
  assert.equal(recordingDuration(null),0);
});

test('a full five-second hard-edged recording fades in and out without exceeding the size cap',()=>{
  const samples=Float32Array.from({length:rate*5},(_,i)=>i%160<80?.25:-.25);
  const out=prepareRecording(samples,rate);
  assert.equal(recordingDuration(out),5);
  assert.equal(out.pcm.length,294000);
  const pcm=decode(out);
  assert.equal(pcm[0],0);
  assert.equal(pcm.at(-1),0);
  assert.ok(Math.abs(pcm[1])<Math.abs(pcm[15]));
  assert.ok(Math.abs(pcm.at(-2))<Math.abs(pcm.at(-16)));
  assert.ok(pcm.every(v=>Math.abs(v)<=29205));
  assert.deepEqual(validateRecording(out),out);
});

test('an impact at either endpoint survives de-clicking and a quiet baseline is removed',()=>{
  for (const index of [0,rate-1]) {
    const input=new Float32Array(rate);
    input[index]=-.05;
    assert.ok(decode(prepareRecording(input)).some(v=>v<-29000));
  }
  const biased=impulse().map(v=>v+.04);
  const pcm=decode(prepareRecording(biased));
  assert.ok(pcm.length<rate*.04);
  assert.equal(pcm.filter(v=>v!==0).length,2);
});

test('silent, corrupt, overlong and incorrectly decoded inputs are rejected clearly',()=>{
  for (const samples of [
    new Float32Array(rate),new Float32Array(rate).fill(.2),impulse().map(x=>x*.0001)
  ]) assert.throws(()=>prepareRecording(samples),/too quiet/i);
  for (const x of [NaN,Infinity,-Infinity]) {
    const bad=impulse();bad[10]=x;
    assert.throws(()=>prepareRecording(bad),/invalid samples/i);
  }
  assert.throws(()=>prepareRecording(new Float32Array(0)),/empty/i);
  assert.throws(()=>prepareRecording(new Float32Array(5*rate+1)),/five seconds/i);
  assert.throws(()=>prepareRecording([],rate),/mono/i);
  assert.throws(()=>prepareRecording(impulse(),44100),/22,050/);
});

test('validation rebuilds a bounded plain object and rejects incorrect mix controls',()=>{
  const out=prepareRecording(impulse());
  for (const controls of [{gain:0,speed:.4,cutoff:100},{gain:1,speed:2,cutoff:10000}]) {
    const copy={...out,...controls};
    const cleaned=validateRecording({...copy,filename:'ignored',nested:{private:true}});
    assert.deepEqual(cleaned,copy);
    assert.notEqual(validateRecording(copy),copy);
  }
  for (const bad of [
    {rate:44100},{rate:'22050'},{gain:Infinity},{gain:-.1},{gain:1.01},
    {speed:.39},{speed:2.01},{speed:'1'},{cutoff:99},{cutoff:10001},{cutoff:NaN}
  ]) assert.throws(()=>validateRecording({...out,...bad}),/invalid/i);
  for (const bad of [null,undefined,[],{},7]) assert.throws(()=>validateRecording(bad),/invalid/i);
});

test('malformed, noncanonical, odd-sized or excessive PCM never reaches the renderer',()=>{
  const out=prepareRecording(impulse());
  for (const pcm of [
    '',null,17,'!!!!','AAA','AB==','AAAA','AAE=    ','AAH=',
    'data:audio/wav;base64,'+out.pcm,'A'.repeat(294004)
  ]) {
    assert.throws(()=>validateRecording({...out,pcm}),/invalid/i);
    assert.throws(()=>recordingDuration({...out,pcm}),/invalid/i);
  }
});

import {recordingWav,sampleLength} from '../public/modules/recording.mjs';
test('design WAV and layered recording share a start time, duration and exact PCM',()=>{
 const src=new Float32Array(44100);src[22050]=.9;src[23000]=-.75;
 const sample=prepareRecording(src);
 const file=Buffer.from(recordingWav(sample));
 assert.equal(file.toString('ascii',8,12),'WAVE');
 assert.equal(file.readUInt32LE(24),22050);
 assert.equal(file.readUInt32LE(40),file.length-44);
 assert.deepEqual(file.subarray(44),Buffer.from(sample.pcm,'base64'));
 assert.equal((file.length-44)/2/22050,recordingDuration(sample));
 assert.ok(recordingDuration(sample)<.2);
});
test('the recording editor expands slow takes while respecting the five second limit',()=>{
 const tap=prepareRecording(Float32Array.from({length:22048},(_,j)=>j%2?.3:-.3));
 assert.equal(sampleLength({...tap,speed:.4},1),2.5);
 assert.equal(sampleLength({...tap,speed:2},1),1);
 assert.equal(sampleLength({...tap,speed:.4,pcm:Buffer.alloc(22050*6).toString('base64')},1),5);
});

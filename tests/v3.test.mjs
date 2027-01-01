import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {render, standalone, usesV3, encodeWav} from '../public/modules/engine.mjs';
import {render as classic} from '../public/modules/classic.mjs';
import {neonExample} from '../public/modules/showcase.mjs';
import {textures} from '../public/modules/textures.mjs';
import {examples} from '../public/modules/examples.mjs';
import {validSource} from '../public/modules/palette.mjs';
import {sanitizePatch} from '../api/gemini.mjs';
import {openSession,serialize} from '../public/modules/sessions.mjs';

const energy=s=>s.reduce((sum,x)=>sum+x*x,0);
function audible(samples){
  assert.ok(energy(samples)>1e-5);
  assert.ok(samples.every(s=>Number.isFinite(s)&&Math.abs(s)<=.920001));
  assert.ok(samples.at(-1)===0);
}
test('V3 restores the exact original engine per take when opening an older file',()=>{
  const source=neonExample('airlock');
  const {session,index}=openSession(source,structuredClone);
  const a=session.takes[0].patch,b=session.takes[1].patch;
  assert.deepEqual(render(b),classic(b));
  b.engine=3;
  const copy=openSession(JSON.parse(serialize(session,index)),structuredClone);
  assert.equal(usesV3(copy.session.takes[0].patch),false);
  assert.equal(usesV3(copy.session.takes[1].patch),true);
  assert.deepEqual(render(copy.session.takes[0].patch),classic(a));
  assert.notDeepEqual(render(b),classic(b));
  assert.deepEqual(render(copy.session.takes[1].patch),render(b));
});
test('V3 hits the requested bolt time on seed one with an aligned multi-layer onset',()=>{
  const {patch}=neonExample('airlock').takes[1];
  const p={...patch,engine:3,room:0,layers:patch.layers.filter(l=>l.start>=1.35)};
  const x=render(p);
  const bolt=Math.round(1.35*44100);
  assert.equal(energy(x.subarray(0,bolt)),0);
  assert.ok(energy(x.subarray(bolt,bolt+200))>1);
  audible(x);
});
test('each V3 source survives the API schema, and variations change the audio',()=>{
  for(const {patch} of [...textures,...examples]){
    assert.deepEqual(sanitizePatch(patch),patch);
    assert.ok(patch.layers.every(validSource));
    const p={...patch,engine:3}, a=render(p,{},1,22050), b=render(p,{},2,22050);
    audible(a);audible(b);
    assert.notDeepEqual(a,b);
    assert.deepEqual(render(p,{},1,22050),a);
    assert.equal(a.length,Math.round(p.duration*22050));
  }
});
test('standalone V3 runs without an import or network and yields identical WAV bytes',()=>{
  const patch={...textures[0].patch,engine:3,duration:.37,layers:[
    ...textures.map(x=>x.patch.layers[0]),examples[6].patch.layers[0],
    {...examples[0].patch.layers[1],start:0,attack:.007,decay:.23}
  ]};
  const knobs={space:.42,tightness:.62,hardness:.52};
  const js=standalone(patch,knobs,114);
  const play=runInNewContext(js+'\nplayFoley;',Object.create(null));
  const ctx={destination:{},createBuffer(ch,n,rate){
    assert.equal(ch,1);assert.equal(rate,44100);const x=new Float32Array(n);return {getChannelData:()=>x};
  },createBufferSource(){return {connect(){},start(){}}}};
  const recorded=play(ctx).buffer.getChannelData(0);
  audible(recorded);
  assert.deepEqual(encodeWav(recorded),encodeWav(render(patch,knobs,114)));
});
test('new motions are safe across extreme frequency sweeps and sample rates',()=>{
  for (const rate of [8000,22050,44100,48000,96000,192000]){
    for(const {patch} of textures) {
      const p={...patch,duration:.108,room:0,engine:3,layers:[{
        ...patch.layers[0],frequency:18000,endFrequency:20,start:0,attack:.0001,texture:1,decay:.095,q:16
      }]};
      const result=render(p,{hardness:1,space:.5},87,rate);
      audible(result);
      assert.equal(result.length,Math.round(p.duration*rate));
    }
  }
});
test('short auto impacts do not grow a friction tail at high texture',()=>{
  const layer={kind:'noise',material:'pink',motion:'auto',texture:1,start:0,gain:.62,
    frequency:1300,endFrequency:700,attack:.001,decay:.15,q:1.5};
  const p={duration:.4,engine:3,room:0,layers:[layer]};
  const s=render(p),scrape=render({...p,layers:[{...layer,motion:'scrape'}]});
  const at=Math.round(.075*44100);
  assert.ok(energy(s.subarray(at))/energy(s)<.012);
  assert.ok(energy(scrape.subarray(at))/energy(scrape)>.02);
});
test('V3 clean tone stays sinusoidal without motor flutter or added friction',()=>{
  const p={engine:3,duration:.5,room:0,drive:0,layers:[{...textures[2].patch.layers[0],attack:.05,
    gain:.2,frequency:480,endFrequency:480,texture:0,decay:.45}]};
  const s=render(p,{},1,48000).subarray(2400,7200);
  // Measure successive 12-cycle windows. Comparing the entire fading note
  // to a constant-amplitude reference incorrectly counts its intended decay.
  for(let j=0;j<4;j++){
    const block=s.subarray(j*1200,(j+1)*1200);
    let sin=0,cos=0;
    for(let i=0;i<block.length;i++){
      const a=i*2*Math.PI*480/48000;
      sin+=block[i]*Math.sin(a);cos+=block[i]*Math.cos(a);
    }
    assert.ok(2*(sin*sin+cos*cos)/(block.length*energy(block))>.99);
  }
  assert.ok(energy(s.subarray(3600))<.5*energy(s.subarray(0,1200)));
});
test('hybrid sample playback remains smooth, bounded and repeatable at altered speeds',()=>{
  const pcm=Buffer.alloc(11024);
  for(let i=0;i<pcm.length/2;i++)pcm.writeInt16LE(Math.round(18000*Math.sin(i*.164)),i*2);
  for(const speed of [.4,.86,1.35,2]){
    const p={duration:.28,engine:3,room:.15,layers:[],sample:{rate:22050,speed,cutoff:9000,pcm:pcm.toString('base64'),gain:.44}};
    const x=render(p,{},1,16000);
    audible(x);assert.deepEqual(render(p,{},1,16000),x);
  }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {render,encodeWav,standalone} from '../public/modules/engine.mjs';
import {trials} from '../public/modules/trials.mjs';
import {openSession,serialize} from '../public/modules/sessions.mjs';
import {vaultSession} from '../public/modules/featured.mjs';
import {sanitizePatch} from '../api/gemini.mjs';

const file=name=>readFileSync(new URL((name.endsWith('.html')||name.endsWith('.js')?'../public/vault/':'../examples/')+name,import.meta.url));
const vault=JSON.parse(file('vault.foley.json'));
const {patch,macros,seed}=vault.takes[vault.selected];

test('the Airlock example contains two distinct Neon takes with their original receipts',()=>{
  const raw=JSON.parse(file('airlock.sierrafx.json'));
  const {session,index}=openSession(raw,structuredClone);
  const recorded=trials.find(t=>t.id==='airlock').neon;
  assert.equal(index,1);
  assert.equal(session.prompt,recorded.prompt);
  assert.equal(session.note,recorded.note);
  assert.deepEqual(session.takes,recorded.takes.slice(0,2));
  assert.deepEqual(session.passes,recorded.passes.slice(0,2));
  assert.deepEqual(session.passes.map(x=>x.model),['gemini-4-neon','gemini-4-neon']);
  assert.notDeepEqual(...session.takes.map(({patch})=>sanitizePatch(patch)));
  assert.deepEqual(JSON.parse(serialize(session,index)),raw);
});

test('the demo session reproduces both shipped exports exactly',()=>{
  assert.deepEqual(vaultSession,vault);
  assert.equal(vault.passes[1].model,'gemini-helium');
  assert.equal(vault.passes[2].model,'gemini-helium');
  assert.equal(standalone(patch,macros,seed),file('vault.js').toString());
  assert.deepEqual(Buffer.from(encodeWav(render(patch,macros,seed))),file('vault.wav'));
  assert.equal(file('try.html').toString().includes('src="./vault.js"'),true);
});

test('the exported game effect plays every seed in the video without a network or database',()=>{
  const play=runInNewContext(file('vault.js').toString()+'\nplayFoley');
  let started=0;
  const ctx={
    destination:{},
    createBuffer(n,len,rate){
      assert.equal(n,1);assert.equal(rate,44100);
      const samples=new Float32Array(len);
      return {getChannelData:()=>samples};
    },
    createBufferSource(){return {connect(dest){assert.equal(dest,ctx.destination)},start(){started++}}}
  };
  for(let k=1;k<=6;k++){
    const src=play(ctx,k);
    const pcm=src.buffer.getChannelData(0);
    assert.deepEqual(pcm,render(patch,macros,k));
    let peak=0;
    for(let i=0;i<pcm.length;i++)if(Math.abs(pcm[i])>Math.abs(pcm[peak]))peak=i;
    assert.ok(Math.abs(peak/44100-.48)<.08);
  }
  assert.equal(started,6);
});

test('both legacy sessions contain three distinct safe takes with a locked final layout',()=>{
  for(const name of ['vault','airlock']){
    const p=JSON.parse(file(name+'.foley.json'));
    const [a,b,c]=p.takes.map(t=>sanitizePatch(t.patch));
    assert.notDeepEqual(a,b);assert.notDeepEqual(b,c);
    const fixed=x=>x.layers.map(l=>[l.label,l.kind,l.material,l.start,l.attack,l.decay,l.texture]);
    assert.deepEqual(fixed(b),fixed(c));assert.equal(b.duration,c.duration);
    assert.equal(p.selected,2);
    assert.equal(p.foleyloop,2);
  }
});

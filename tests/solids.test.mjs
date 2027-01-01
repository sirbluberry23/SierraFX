import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { render, standalone } from '../public/modules/engine.mjs';

const materials=['metal','glass','wood','plastic','stone','ceramic'];
const one=(material,texture=.26)=>({
  name:'Contact',duration:.62,room:0,drive:.13,
  layers:[{label:'Strike',kind:'modal',material,start:0,gain:.7,
    attack:.00065,decay:.53,frequency:733,endFrequency:725.67,q:5,texture}]
});
const level=(pcm,start,end)=>{
  const a=Math.floor(start*44100),b=Math.floor(end*44100);
  let sum=0;
  for(let i=a;i<b;i++)sum+=pcm[i]*pcm[i];
  return Math.sqrt(sum/(b-a));
};

test('at identical settings the six materials ring and damp differently',()=>{
  const signals=Object.fromEntries(materials.map(m=>[m,render(one(m))]));
  const prints=new Set(Object.values(signals).map(s=>Buffer.from(s.buffer).toString('base64',0,4096)));
  assert.equal(prints.size,materials.length);
  const tail=x=>level(x,.075,.24)/level(x,0,.022);
  assert.ok(tail(signals.glass)>tail(signals.wood));
  assert.ok(tail(signals.ceramic)>2*tail(signals.plastic));
  assert.ok(tail(signals.metal)>2*tail(signals.stone));
});

test('loose surfaces transfer more energy into secondary contacts',()=>{
  for(const material of materials){
    const seated=render(one(material)),loose=render(one(material,.96));
    const ratio=x=>level(x,.075,.25)/level(x,0,.022);
    assert.ok(ratio(loose)>1.25*ratio(seated),material);
  }
});

test('plastic and ceramic stay finite, bounded, and repeatable at common rates',()=>{
  for(const rate of [8000,22050,44100,48000,96000]){
    for(const material of ['plastic','ceramic']){
      const p=one(material,.81);
      const signal=render(p,{},7,rate);
      assert.ok(signal.some(x=>Math.abs(x)>.05));
      assert.ok(signal.every(x=>Number.isFinite(x)&&Math.abs(x)<=.921));
      assert.deepEqual(signal,render(p,{},7,rate));
      assert.notDeepEqual(signal,render(p,{},8,rate));
    }
  }
});

test('new material voices are embedded in the exported function',()=>{
  const p=one('ceramic');
  p.layers.push({...one('plastic',.67).layers[0],start:.032});
  const play=runInNewContext(standalone(p,{},3)+'\nplayFoley;',Object.create(null));
  const ctx={
    destination:{},
    createBuffer(channels,length){
      const data=new Float32Array(length);
      return { getChannelData:()=>data };
    },
    createBufferSource(){ return {connect(){},start(){}}; }
  };
  assert.deepEqual(play(ctx).buffer.getChannelData(0), render(p,{},3));
});

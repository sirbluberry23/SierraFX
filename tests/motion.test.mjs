import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {render,standalone} from '../public/modules/engine.mjs';

const choices = ['air', 'cloth', 'gravel', 'scrape', 'motor'];
function patch(motion, changes={}) {
  return {
    name:'Moving material',duration:0.71,room:0,drive:0.1,
    layers: [{
      kind:'noise',material:'pink',label:'Motion',start:0,
      gain:0.6,attack:0.046,decay:0.58,texture:0.79,q:1.35,
      frequency:440,endFrequency:750,motion,...changes
    }]
  };
}
function rms(samples) {
  return Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length);
}

test('motion sources change the acoustic result and preserve legacy defaults',()=>{
  const outputs=choices.map(m=>render(patch(m)));
  for(let i=0;i<outputs.length;i++){
    const s=outputs[i];
    assert.ok(rms(s)>0.02 && rms(s)<0.39, choices[i]);
    assert.ok(s.every(x=>Number.isFinite(x)&&Math.abs(x)<=.921));
    assert.deepEqual(s,render(patch(choices[i]),{},1));
    assert.notDeepEqual(s,render(patch(choices[i]),{},2));
    for(let j=0;j<i;j++){
      const diff=rms(s.map((x,k)=>x-outputs[j][k]));
      assert.ok(diff>0.03,choices[i]+' vs '+choices[j]);
    }
  }
  const legacy=patch('auto');
  delete legacy.layers[0].motion;
  assert.deepEqual(render(legacy),render(patch('auto')));
});

test('short contacts, low sample rates and extreme sweeps remain bounded',()=>{
  for(const rate of [8000,22050,44100,48000,96000]){
    for(const mode of [...choices,'fm']){
      const p=patch(mode==='fm'?'motor':mode,{
        ...(mode==='fm'?{kind:'fm',material:'sine'}:{}),
        attack:0.0002,decay:0.016,frequency:18000,endFrequency:20,q:16,texture:1
      });
      p.duration=.06;
      const s=render(p,{hardness:1,tightness:1},314,rate);
      assert.ok(s.every(x=>Number.isFinite(x)&&Math.abs(x)<=.921),mode+' '+rate);
      assert.ok(rms(s)>1e-4);
      assert.equal(Math.abs(s[0]),0);
      assert.equal(Math.abs(s.at(-1)),0);
    }
  }
});

test('motor drive reacts to shaft speed and load without moving the onset',()=>{
  const base={kind:'fm',material:'sine',start:0.012,gain:.45,frequency:115,endFrequency:240};
  const renderAt=options=>render(patch('motor',{...base,...options}));
  const a=renderAt({}), b=renderAt({texture:.16}), c=renderAt({endFrequency:140});
  assert.equal(a.findIndex(Boolean),b.findIndex(Boolean));
  assert.equal(a.findIndex(Boolean),c.findIndex(Boolean));
  assert.ok(rms(a.map((x,i)=>x-b[i]))>.025);
  assert.ok(rms(a.map((x,i)=>x-c[i]))>.025);
});

test('the exported standalone includes all motion sources with exact sample parity',()=>{
  const p=patch('air');
  p.duration=.19;
  p.layers=choices.map((motion,i)=>patch(motion,{start:i*.009,gain:.23,attack:.012,decay:.13}).layers[0]);
  p.layers.push(patch('motor',{kind:'fm',material:'sine',start:0,attack:.02,decay:.15}).layers[0]);
  const play=runInNewContext(standalone(p,{},47)+'\nplayFoley;',Object.create(null));
  const source=play({
    destination:{},
    createBuffer(channels,n){ const pcm=new Float32Array(n);return {getChannelData:()=>pcm}; },
    createBufferSource(){return {connect(){},start(){}};}
  });
  assert.deepEqual(source.buffer.getChannelData(0),render(p,{},47));
});

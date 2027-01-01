// Offline regression tests for the recorded Carbon and Neon sessions.
// The selected index is a UI cursor. Always compare take C, even when a
// different take happened to be selected at the time of export.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trials} from '../public/modules/trials.mjs';
import {render} from '../public/modules/engine.mjs';
import {sanitizePatch} from '../api/gemini.mjs';

const durations={mug:1.45,gravel:1,airlock:1.9};

test('saved trials pair the same three sound briefs in listening order',()=>{
  assert.deepEqual(trials.map(t=>t.id),Object.keys(durations));
  assert.equal(new Set(trials.map(t=>t.carbon.prompt)).size,trials.length);
  for(const {id,name,carbon,neon} of trials){
    assert.ok(typeof name==='string'&&name.trim().length);
    assert.equal(carbon.prompt,neon.prompt,id);
    assert.equal(carbon.feedback,'');
    assert.equal(neon.feedback,'');
    assert.notDeepEqual(carbon.takes[2].patch,neon.takes[2].patch);
  }
});

function checkPass(pass,model){
  assert.equal(pass.model,model);
  assert.ok(!pass.fallback&&!pass.fallbackFrom&&!pass.repaired);
  assert.ok(Number.isSafeInteger(pass.elapsedMs)&&pass.elapsedMs>0);
  const {promptTokenCount:input,candidatesTokenCount:output,thoughtsTokenCount:thoughts,totalTokenCount:total}=pass.usage;
  assert.ok([input,output,thoughts,total].every(Number.isSafeInteger));
  assert.ok(input>0&&output>0&&thoughts>=0);
  assert.equal(input+output+thoughts,total);
}

// Only gain, wetness and drive can change for all sources. The three
// filter controls may also change for noise. All other fields are locked.
function locked({room,drive,layers,...rest}){
  return {...rest,layers:layers.map(({gain,...layer})=>{
    if(layer.kind==='noise'){
      const {frequency,endFrequency,q,...fixed}=layer;
      return fixed;
    }
    return layer;
  })};
}

for(const {id,carbon,neon} of trials){
  test(id+' sessions contain three matched, importable synth passes and two audible final mixes',()=>{
    for(const [name,session] of Object.entries({carbon,neon})){
      const model='gemini-4-'+name;
      assert.equal(session.foleyloop,2);
      assert.equal(session.model,model);
      assert.equal(session.passes.length,3);
      assert.equal(session.takes.length,3);
      assert.ok([0,1,2].includes(session.selected));
      assert.ok(Buffer.byteLength(JSON.stringify(session,null,2))<=64000);
      for(const key of ['prompt','intent','note','mixNote']){
        const value=session[key];
        assert.ok(typeof value==='string'&&value.trim().length>0);
        assert.ok(value.length<=(key==='prompt'?900:500));
      }
      for(let i=0;i<3;i++){
        checkPass(session.passes[i],model);
        const {patch,seed,macros}=session.takes[i];
        assert.equal(seed,1);
        assert.deepEqual(macros,{hardness:.5,space:.5,tightness:.5});
        assert.equal(patch.duration,durations[id]);
        // The synthesizer allowlist excludes recorded speech and custom code.
        assert.ok(!Object.hasOwn(patch,'sample'));
        assert.deepEqual(sanitizePatch(patch),patch);
      }
      const [a,b,c]=session.takes;
      assert.notDeepEqual(a.patch,b.patch);
      assert.deepEqual(locked(b.patch),locked(c.patch));
      const signal=render(c.patch,c.macros,c.seed,44100);
      assert.equal(signal.length,Math.round(44100*durations[id]));
      assert.ok(signal.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
      assert.ok(signal.some(x=>Math.abs(x)>.05));
    }
  });
}

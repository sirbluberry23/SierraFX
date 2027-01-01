import {test} from 'node:test';
import assert from 'node:assert/strict';
import {neonExample} from '../public/modules/showcase.mjs';
import {makePair} from '../public/modules/pair.mjs';
import {openSession,serialize} from '../public/modules/sessions.mjs';
import {trials} from '../public/modules/trials.mjs';
import {markup} from '../public/modules/ui.mjs';
import {defaultMode,defaultModel} from '../api/gemini.mjs';

test('studio, server and opening example agree on Neon',()=>{
  assert.equal(defaultMode,'neon');
  assert.equal(defaultModel,'gemini-4-neon');
  assert.match(markup,/<option value="neon" selected>Gemini Neon<\/option>/);
  assert.match(markup,/SierraFX/);
  assert.ok(markup.replace(/<[^>]*>/g,'').includes('Describe any sound. Hear it. Edit every layer.'));
  assert.ok(markup.includes('Sound design with Gemini.'));
  assert.doesNotMatch(markup,/FoleyLoop/);
  assert.equal(neonExample().prompt,trials.find(t=>t.id==='airlock').neon.prompt);
  assert.equal(neonExample().takes[1].patch.name,'Sci-Fi Airlock Seal');
});

test('every featured session uses the original first two Neon requests, notes and take data',()=>{
  for(const {id,neon} of trials){
    const saved=neonExample(id);
    const {session,index}=openSession(saved,structuredClone);
    assert.equal(index,1);
    assert.deepEqual(session.takes,neon.takes.slice(0,2));
    assert.deepEqual(session.passes,neon.passes.slice(0,2));
    assert.ok(session.passes.every(p=>p.model===defaultModel));
    assert.equal(session.note,neon.note);
    assert.equal(session.older,undefined);
    assert.deepEqual(JSON.parse(serialize(session,index)),saved);
  }
});
test('Play both keeps the original amplitudes and tracks different lengths across a silent gap',()=>{
  const a=Float32Array.of(0.5,-0.75,0.25,0);
  const b=Float32Array.of(0.9,0.05);
  const pair=makePair(a,b,8);
  assert.deepEqual(pair.samples,Float32Array.of(...a,0,0,...b));
  assert.deepEqual(pair.position(0),[0,0]);
  assert.deepEqual(pair.position(0.25),[0,0.5]);
  assert.deepEqual(pair.position(0.5),[-1,0]);
  assert.deepEqual(pair.position(0.75),[1,0]);
  assert.deepEqual(pair.position(0.875),[1,0.5]);
  assert.deepEqual(pair.position(1),[1,1]);
});


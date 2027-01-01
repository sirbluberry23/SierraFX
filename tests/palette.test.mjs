import {test} from 'node:test';
import assert from 'node:assert/strict';
import {examples} from '../public/modules/examples.mjs';
import {render} from '../public/modules/engine.mjs';
import {sanitizePatch} from '../api/gemini.mjs';
import {validSource} from '../public/modules/palette.mjs';

test('all local examples round-trip for refinement and contain audible, bounded effects',()=>{
  const seen=new Set();
  for (const {patch,prompt} of examples) {
    assert.ok(prompt.length>10);
    assert.deepEqual(sanitizePatch(JSON.parse(JSON.stringify(patch))),patch);
    assert.ok(!seen.has(patch.name));seen.add(patch.name);
    for(const l of patch.layers)assert.ok(validSource(l));
    const pcm=render(patch);
    assert.ok(pcm.some(v=>Math.abs(v)>.25));
    assert.ok(pcm.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
    assert.equal(pcm.length,Math.round(patch.duration*44100));
  }
});
test('invalid gestures and materials cannot be imported as a source',()=>{
  assert.equal(validSource({kind:'__proto__',material:'stone'}),false);
  assert.equal(validSource({kind:'modal',material:'glass',motion:'motor'}),false);
  assert.equal(validSource({kind:'noise',material:'pink',motion:'air'}),true);
  assert.equal(validSource({kind:'noise',material:'pink',motion:'__proto__'}),false);
  assert.equal(validSource({kind:'fm',material:'sine'}),true);
});

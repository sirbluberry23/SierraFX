import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openSession,serialize,switchRevision} from '../public/modules/sessions.mjs';
import {vaultSession} from '../public/modules/featured.mjs';
import {trials} from '../public/modules/trials.mjs';
import {markup} from '../public/modules/ui.mjs';

test('studio has two playable takes, A and B',()=>{
  assert.equal((markup.match(/<article class="take"/g)||[]).length,2);
  assert.ok(markup.includes('Play take A')&&markup.includes('Play take B'));
  assert.doesNotMatch(markup,/Play take C|A \/ B \/ C|three passes|take2/);
});
test('a live A/B session keeps its two takes and usage on export and import',()=>{
  const s=structuredClone(trials[0].neon);
  delete s.mixNote;
  s.takes.pop();s.passes.pop();
  const data=JSON.parse(serialize(s,1));
  assert.equal(data.foleyloop,1);assert.equal(data.takes.length,2);
  assert.equal('mixNote' in data,false);
  const loaded=openSession(data,structuredClone);
  assert.equal(loaded.index,1);
  assert.deepEqual(loaded.session.passes,s.passes);
  assert.deepEqual(loaded.session.takes,s.takes);
  assert.deepEqual(JSON.parse(serialize(loaded.session,1)),data);
});
test('the original vault and all six comparison runs preserve the intermediate and final edits',()=>{
  for(const p of [vaultSession,...trials.flatMap(t=>[t.carbon,t.neon])]){
    const {session:s}=openSession(p,structuredClone);
    const [a,b,c]=p.takes;
    assert.deepEqual(s.takes,[a,c]);
    assert.equal(s.note,p.mixNote);
    assert.deepEqual(JSON.parse(serialize(s,1)).takes,[a,b,c]);
    switchRevision(s);assert.deepEqual(s.takes,[a,b]);assert.equal(s.note,p.note);
    s.takes[1].patch.name='Earlier edit';
    const saved=JSON.parse(serialize(s,1));
    assert.equal(saved.selected,1);assert.equal(saved.takes[1].patch.name,'Earlier edit');
    assert.equal(saved.takes[2].patch.name,c.patch.name);
    const second=openSession(saved,structuredClone);
    assert.equal(second.session.takes[1].patch.name,'Earlier edit');
    switchRevision(second.session);
    assert.deepEqual(second.session.takes[1],c);
    assert.equal(JSON.parse(serialize(second.session,1)).selected,2);
  }
});
test('a canceled pass leaves a session with playable A, and a recorded layer is audio only',()=>{
  const p={...vaultSession,foleyloop:1,takes:[vaultSession.takes[0],null]};
  const {session,index}=openSession(p,structuredClone);
  assert.equal(index,0);assert.equal(session.takes[1],null);
  assert.equal(JSON.parse(serialize(session,0)).takes[1],null);
  session.takes[0].patch.sample={pcm:[1,2]};assert.throws(()=>serialize(session,0));
  assert.throws(()=>openSession({...p,foleyloop:2},structuredClone));
});

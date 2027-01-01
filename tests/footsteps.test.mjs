import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {encodeWav, standalone} from '../public/modules/engine.mjs';
import {openSession, serialize} from '../public/modules/sessions.mjs';

const read = name => readFileSync(new URL('../examples/footsteps/'+name, import.meta.url), 'utf8');
const game = read('gravel.js');
const html = read('index.html');
// Digests of the five source WAVs used for the demo, before video mixing.
const soundtrack = [
  '3dacd9278a8539ad453a31d8415613d1d07bf367cb0b36866db7456d84f7c64e',
  '2c8583d62c69d47cf96bab4dd4b3ede92379d249f73664a70a8c819d3c2f7521',
  '5d3c12679abf5fbab34cbaea96e9d6b8bb5cf20b49651ca76bc740e2461d0aad',
  '947d59b8d0b3a9b8e76c545699509cb664cc56f7999b2031f016abbcd49200e8',
  '53fc0ef35c62997568eb0391371de1724472518e7fd2dc951ac6b8cd1a006526'
];

test('gravel.js is the exact take B export of the editable two-pass Neon demo', () => {
  const raw = JSON.parse(read('gravel.sierrafx.json'));
  const {session, index} = openSession(raw, structuredClone);
  assert.equal(index, 1);
  assert.deepEqual(session.passes.map(p => p.model), ['gemini-4-neon','gemini-4-neon']);
  assert.deepEqual(JSON.parse(serialize(session,index)), raw);
  const {patch, macros, seed} = session.takes[index];
  assert.equal(seed, 1);
  assert.equal(patch.duration, 0.6);
  assert.equal(game, standalone(patch, macros, seed));
  assert.match(html, /<script src="\.\/gravel\.js"><\/script>/);
});

test('offline replay schedules the nine demo strikes with exact WAVs and 650 ms spacing', async () => {
  // Execute both shipped scripts with a minimal audio clock and event surface.
  const sounds = [];
  class OfflineAudioContext {
    createBuffer(channels,length,rate) {
      assert.deepEqual([channels,length,rate], [1,26460,44100]);
      const samples = new Float32Array(length);
      return {getChannelData: () => samples};
    }
    createBufferSource() { return this.source = {connect(){}, start(){}}; }
    async startRendering() { return this.source.buffer; }
  }
  class AudioContext {
    state = 'running';
    currentTime = 3;
    createBufferSource() {
      return {
        connect(){}, disconnect(){}, stop(){ this.stopped = true; },
        start(when) { this.when = when; sounds.push(this); }
      };
    }
  }
  const panel = textContent => ({
    button:{textContent, disabled:true},
    classList:{add(){},remove(){}},
    querySelector(tag) { return tag === 'button' ? this.button : {appendChild(){}}; }
  });
  const ui = {same:panel('Play same step'), varied:panel('Play variations'), status:{}};
  const document = {
    getElementById:id=>ui[id], addEventListener(){},
    createElement:()=>({removeAttribute(){},insertAdjacentHTML(){}})
  };
  const window = {OfflineAudioContext, AudioContext, addEventListener(){}};
  const player = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(game+'\n'+player, {document, window, requestAnimationFrame(){}, cancelAnimationFrame(){}});
  await new Promise(resolve => setImmediate(resolve));
  const {same:{button:same},varied:{button:varied}} = ui;
  assert.ok(!same.disabled && !varied.disabled);
  await same.onclick();
  assert.equal(sounds.length, 4);
  await same.onclick();
  assert.ok(sounds.every(source => source.stopped));
  await varied.onclick();
  assert.equal(sounds.length, 9);
  for (const group of [sounds.slice(0,4), sounds.slice(4)]) {
    group.forEach((s,i) => assert.ok(Math.abs(s.when-group[0].when-i*0.65) < 1e-8));
  }
  const hashes = sounds.map(s => createHash('sha256').update(
    Buffer.from(encodeWav(s.buffer.getChannelData(0)))
  ).digest('hex'));
  assert.equal(new Set(hashes).size, 5);
  assert.deepEqual(hashes,[...Array(4).fill(soundtrack[0]), ...soundtrack]);
  sounds.at(-1).onended();
  assert.equal(varied.textContent, 'Play variations');
  await same.onclick();
  assert.equal(sounds.length,13);
});

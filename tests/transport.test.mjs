import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTransport} from '../public/modules/transport.mjs';

const effect=new Float32Array(4410).fill(.4);

function studio(t,initial='running') {
  t.mock.timers.enable({apis:['setTimeout','setInterval']});
  const devices=[],events=[],frames=new Map();
  let frameId=0;
  function install(k,v) {
    const before=Object.getOwnPropertyDescriptor(globalThis,k);
    globalThis[k]=v;
    t.after(()=>{if (before) Object.defineProperty(globalThis,k,before);else delete globalThis[k];});
  }
  class Device extends EventTarget {
    currentTime=0;
    sampleRate=48000;
    destination={};
    state=initial;
    requests=[];
    nodes=[];
    gains=[];
    constructor(){super();devices.push(this);}
    resume(){return new Promise((resolve,reject)=>this.requests.push({resolve,reject}));}
    transition(state){this.state=state;this.dispatchEvent(new Event('statechange'));}
    close(){this.state='closed';return Promise.resolve();}
    createBuffer(channels,n,rate){
      assert.equal(channels,1);
      return {duration:n/rate,rate,copyToChannel(data,channel){
        assert.equal(channel,0);this.samples=data.slice();
      }};
    }
    createBufferSource(){
      const node={
        connect(to){this.output=to;},
        disconnect(){this.disconnected=true;},
        start(time,offset){this.time=time;this.offset=offset;},
        stop(time=0){this.stopped=time;}
      };
      this.nodes.push(node);return node;
    }
    createGain(){
      const changes=[];
      const gain={changes,connect(){},disconnect(){this.disconnected=true;},gain:{
        setValueAtTime:(v,t)=>changes.push(['set',v,t]),
        linearRampToValueAtTime:(v,t)=>changes.push(['ramp',v,t]),
        cancelScheduledValues:t=>changes.push(['cancel',t]),
        setTargetAtTime:(v,t)=>changes.push(['target',v,t])
      }};
      this.gains.push(gain);return gain;
    }
    get effects(){return this.nodes.filter(n=>n.buffer?.samples);}
  }
  t.after(()=>player.destroy());
  install('AudioContext',Device);
  install('requestAnimationFrame',fn=>{frames.set(++frameId,fn);return frameId;});
  install('cancelAnimationFrame',id=>frames.delete(id));
  const player=createTransport({
    onStart:i=>events.push(['start',i]),onStop:i=>events.push(['stop',i]),
    onProgress:(i,f)=>events.push(['progress',i,f]),onError:s=>events.push(['error',s])
  });
  const advance=()=>{const queue=Array.from(frames.values());frames.clear();for(const fn of queue)fn();};
  return {devices,player,events,advance,frames};
}

test('cold start resumes synchronously and schedules the full one-shot after unlock',async t=>{
  const {devices,player,events,advance,frames}=studio(t,'suspended');
  const pending=player.play(effect,0);
  const ctx=devices[0];
  assert.equal(ctx.requests.length,1);
  assert.equal(player.index,0);
  assert.equal(ctx.effects.length,0);
  assert.deepEqual(events,[]);
  ctx.currentTime=.04;
  ctx.transition('running');
  ctx.requests[0].resolve();
  assert.equal(await pending,true);
  const [voice]=ctx.effects;
  assert.ok(voice.time>=.09);
  assert.equal(voice.offset,0);
  assert.deepEqual(voice.buffer.samples,effect);
  assert.deepEqual(events,[['start',0],['progress',0,0]]);
  ctx.currentTime=voice.time+.05;
  advance();
  assert.ok(Math.abs(events.at(-1)[2]-.5)<1e-6);
  voice.onended();
  assert.equal(player.index,-1);
  assert.deepEqual(events.at(-1),['stop',0]);
  assert.equal(frames.size,0);
  assert.ok(voice.disconnected && ctx.gains[0].disconnected);
});

test('stopping or replacing a pending request cannot produce a late sound',async t=>{
  const {devices,player,events}=studio(t,'suspended');
  const first=player.play(effect,0);
  player.stop();
  assert.equal(await first,false);
  const second=player.play(effect,0);
  const third=player.play(effect,1);
  assert.equal(await second,false);
  const ctx=devices[0];
  ctx.transition('running');
  ctx.requests.forEach(req=>req.resolve());
  assert.equal(await third,true);
  assert.equal(ctx.effects.length,1);
  assert.deepEqual(events.filter(e=>e[0]==='start'),[['start',1]]);
  assert.equal(events.some(e=>e[0]==='error'),false);
});

test('rapid switching cancels a scheduled start and fades a live one before retrigger',async t=>{
  const {devices,player,events}=studio(t);
  await player.play(effect,0);
  const ctx=devices[0];
  const first=ctx.effects[0],lateEnded=first.onended;
  await player.play(effect,1);
  const second=ctx.effects[1],nextEnded=second.onended;
  assert.ok(first.disconnected);
  assert.equal(first.stopped,0);
  ctx.currentTime=second.time+.025;
  await player.play(effect,1,.25);
  const third=ctx.effects[2];
  assert.ok(second.stopped>ctx.currentTime && second.stopped<third.time);
  assert.equal(third.offset,.025);
  assert.ok(ctx.gains[1].changes.some(([kind])=>kind==='target'));
  assert.deepEqual(events.at(-1),['progress',1,.25]);
  lateEnded();nextEnded();
  assert.equal(player.index,1);
  t.mock.timers.tick(60);
  assert.ok(second.disconnected);
  assert.ok(!third.disconnected);
  player.stop();player.stop();
  assert.equal(events.filter(([kind])=>kind==='stop').length,3);
});

test('interrupted output recovers on the next gesture and closed output is replaced',async t=>{
  const {devices,player,events}=studio(t);
  await player.play(effect,0);
  const ctx=devices[0];
  ctx.transition('interrupted');
  assert.equal(player.index,-1);
  assert.match(events.at(-1)[1],/interrupted/i);
  const pending=player.play(effect,1);
  assert.equal(ctx.requests.length,1);
  ctx.transition('running');ctx.requests[0].resolve();
  assert.equal(await pending,true);
  ctx.transition('closed');
  assert.equal(await player.play(effect,0),true);
  assert.equal(devices.length,2);
  assert.equal(devices[1].effects.length,1);
});

test('rejected, blocked and stalled devices reset instead of leaving Play stuck',async t=>{
  const {devices,player,events}=studio(t,'suspended');
  const rejected=player.play(effect,1);
  devices[0].requests[0].reject(Error('private device details'));
  assert.equal(await rejected,false);
  assert.equal(player.index,-1);
  assert.match(events.at(-1)[1],/allow sound/i);
  assert.doesNotMatch(events.at(-1)[1],/private/);
  const blocked=player.play(effect,1);
  t.mock.timers.tick(1900);
  assert.equal(await blocked,false);
  assert.equal(devices[1].state,'closed');
  const stalled=player.play(effect,1);
  devices[2].transition('running');
  assert.equal(await stalled,true);
  t.mock.timers.tick(1300);
  assert.equal(player.index,-1);
  assert.equal(devices[2].state,'closed');
  assert.equal(events.filter(e=>e[0]==='error').length,3);
});

test('reference, preview and variations share one output and respect the supplied rate',async t=>{
  const {devices,player,events}=studio(t);
  const ctx=player.warm();
  const ref=new Float32Array(22050).fill(.01);
  assert.ok(await player.play(ref,-3,.75,22050));
  const src=ctx.effects[0];
  assert.equal(src.buffer.rate,22050);
  assert.equal(src.offset,.75);
  assert.ok(await player.play(effect,-4));
  assert.ok(await player.play(effect,-2));
  assert.equal(devices.length,1);
  assert.equal(events.some(([kind])=>kind==='progress'),false);
  assert.equal(player.index,-2);
  player.destroy();
  assert.equal(ctx.state,'closed');
  assert.equal(player.index,-1);
  assert.ok(ctx.nodes.every(n=>n.disconnected));
  assert.equal(await player.play(ref,-3),false);
});

test('C uses the same seek cursor as A and B, including late-ended and missing-ended recovery',async t=>{
  const {devices,player,events,advance,frames}=studio(t);
  await player.play(effect,1);
  const ctx=devices[0];
  const stale=ctx.effects[0].onended;
  assert.ok(await player.play(effect,2,.5));
  const current=ctx.effects[1];
  assert.equal(player.index,2);
  assert.deepEqual(events.slice(-2),[['start',2],['progress',2,.5]]);
  stale();
  ctx.currentTime=current.time+.025;
  advance();
  assert.equal(events.at(-1)[1],2);
  assert.ok(Math.abs(events.at(-1)[2]-.75)<1e-6);
  ctx.currentTime=current.time+.15;
  t.mock.timers.tick(1250);
  assert.equal(player.index,-1);
  assert.equal(frames.size,0);
  assert.deepEqual(events.at(-1),['stop',2]);
});

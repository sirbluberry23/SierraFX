import {test} from 'node:test';
import assert from 'node:assert/strict';
import {render} from '../public/modules/engine.mjs';

const rate=44100;
const windowOf=(samples,start,end)=>samples.subarray(Math.round(start*rate),Math.round(end*rate));
function power(signal){
  let sum=0;
  for(const x of signal)sum+=x*x;
  return sum/signal.length;
}
function impulse(room,duration=1.3,seed=1) {
  const pcm=Buffer.alloc(8);
  pcm.writeInt16LE(13000,4);
  const sample={rate,pcm:pcm.toString('base64'),speed:1,gain:.8,cutoff:9800};
  return render({room,drive:0,duration,layers:[],sample},{},seed,rate);
}
function maxEcho(signal){
  let max=0;
  for(let n=44;n<1000;n++){
    let product=0,e1=0,e2=0;
    for(let i=n;i<signal.length;i++){
      const x=signal[i],y=signal[i-n];
      product+=x*y;e1+=x*x;e2+=y*y;
    }
    max=Math.max(max,Math.abs(product/Math.sqrt(e1*e2)));
  }
  return max;
}

test('wall reflections retain the initial transient and have a physical propagation delay',()=>{
  const direct=impulse(0);
  for(const room of [.2,.65,1]){
    const wet=impulse(room);
    const first=wet.findIndex((v,i)=>Math.abs(v-direct[i])>.0001)/rate;
    assert.ok(first>.002 && first<.008);
    assert.deepEqual(windowOf(direct,0,.002),windowOf(wet,0,.002));
    assert.ok(power(windowOf(wet,.008,.02))>2*power(windowOf(direct,.008,.02)));
  }
});

test('a large room builds a dense tail without a dominant repeated echo',()=>{
  const wet=impulse(1);
  const early=windowOf(wet,.07,.12), late=windowOf(wet,.33,.44);
  assert.ok(maxEcho(early)<.25);
  assert.ok(maxEcho(late)<.25);
  // Roughly 32% of samples in diffuse Gaussian noise exceed one RMS.
  const rms=Math.sqrt(power(early));
  const fraction=early.filter(x=>Math.abs(x)>rms).length/early.length;
  assert.ok(fraction>.25 && fraction<.39);
  assert.ok(power(late)>0 && power(late)<.12*power(early));
});

test('longer rooms decay more gradually and absorb the brightest reflections first',()=>{
  const small=impulse(.3), large=impulse(1);
  assert.ok(power(windowOf(large,.24,.38))>60*power(windowOf(small,.24,.38)));
  const proportion=signal=>{
    let sum=0;
    for(let i=1;i<signal.length;i++)sum+=(signal[i]-signal[i-1])**2;
    return sum/signal.length/power(signal);
  };
  assert.ok(proportion(windowOf(large,.41,.6))<.5*proportion(windowOf(large,.055,.125)));
});

test('a short export gracefully releases a lingering room without cutting the initial strike',()=>{
  const short=impulse(1,.39), long=impulse(1,.95);
  assert.deepEqual(windowOf(short,0,.22),windowOf(long,0,.22));
  assert.ok(power(windowOf(short,.34,.377))<.05*power(windowOf(long,.34,.377)));
  assert.equal(Math.abs(short.at(-1)),0);
});

test('the treble detector softens sustained brightness more than low-mid body',()=>{
  function decay(period){
    const pcm=Buffer.alloc(2*6000);
    for(let i=0;i<6000;i++)pcm.writeInt16LE(Math.round(11500*Math.sin(2*Math.PI*i/period)),2*i);
    const sample={rate,pcm:pcm.toString('base64'),speed:1,gain:.95,cutoff:10000};
    const signal=render({room:0,drive:.1,duration:.18,layers:[],sample},{},1,rate);
    return power(windowOf(signal,.05,.09))/power(windowOf(signal,.0005,.0025));
  }
  assert.ok(decay(5)<.89*decay(49));
});

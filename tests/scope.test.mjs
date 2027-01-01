import test from "node:test";
import assert from "node:assert/strict";
import { analyze,paint } from "../public/modules/scope.mjs";

const signal=(rate,seconds,fn)=>Float32Array.from({length:Math.round(rate*seconds)},(_,i)=>fn(i/rate,i));
const sine=(hz,t)=>Math.sin(2*Math.PI*hz*t);
const near=(actual,expected,tol)=>assert.ok(Math.abs(actual-expected)<=tol,
  "Expected "+expected+" ± "+tol+", got "+actual);

test("full-scale calibration and off-bin frequency at common sample rates",()=>{
  for (const rate of [22050,44100,48000]) {
    const samples=signal(rate,.6,t=>.5*sine(1000,t));
    const before=samples.slice();
    const out=analyze(samples,rate);
    near(out.duration,.6,1/rate);
    near(out.peakDb,-6.0206,.005);
    near(out.rmsDb,-9.0309,.001);
    near(out.centroidHz,1000,1.5);
    assert.deepEqual(samples,before);
  }
});

test("simultaneous tones are weighted by magnitude, sequential tones by active time",()=>{
  const rate=48000;
  const mix=signal(rate,.5,t=>.8*sine(440,t)+.2*sine(880,t));
  near(analyze(mix,rate).centroidHz,528,6);
  const steps=signal(rate,1,t=>t<.5?.5*sine(440,t):.5*sine(1760,t));
  near(analyze(steps,rate).centroidHz,1100,15);
  const withSilence=signal(rate,2,t=>t<.5?sine(1000,t):0);
  near(analyze(withSilence,rate).centroidHz,1000,40);
});

test("10%-90% envelope attack excludes leading silence",()=>{
  const samples=signal(44100,.51,t=>Math.min(1,Math.max(0,(t-.18)/.1))*sine(2000,t));
  near(analyze(samples).attackMs,80,2);
});

test("empty buffers, digital silence, DC, clipped audio, and isolated impulses",()=>{
  const silent={duration:0,peakDb:-120,rmsDb:-120,attackMs:0,centroidHz:0};
  assert.deepEqual(analyze(new Float32Array(0)),silent);
  assert.deepEqual(analyze(new Float32Array(4410)),{...silent,duration:.1});
  const dc=analyze(new Float32Array(1600).fill(1.25));
  near(dc.peakDb,20*Math.log10(1.25),1e-7);
  assert.equal(dc.centroidHz,0);
  for (const index of [0,12010,23999]) {
    const one=new Float32Array(24000);
    one[index]=1;
    const out=analyze(one,48000);
    near(out.centroidHz,12000,.01);
    near(out.rmsDb,-10*Math.log10(one.length),1e-6);
  }
  assert.throws(()=>analyze([],0),RangeError);
});

// Exercise the actual image and bar buffers without a DOM or audio device.
function surface(width,height) {
  const canvas={getBoundingClientRect:()=>({width,height}),getContext:()=>context};
  const nop=()=>{};
  const context={
    canvas,labels:[],bars:[],
    save:nop,restore:nop,setTransform:nop,clearRect:nop,setLineDash:nop,
    beginPath:nop,moveTo:nop,lineTo:nop,stroke:nop,
    createLinearGradient:()=>({addColorStop:nop}),
    fillText(text,x,y){this.labels.push({text,x,y});},
    fillRect(x,y,w,h){this.bars.push({color:this.fillStyle,x,y,w,h});},
    createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};},
    putImageData(image){this.image=image;}
  };
  return context;
}

test("waveform spans the whole CSS width and scales independently of pixel density",()=>{
  const samples=signal(44100,1,t=>t>.45&&t<.55?sine(400,t):0);
  const previous=globalThis.devicePixelRatio;
  try {
    globalThis.devicePixelRatio=2;
    const s=surface(310,132);
    paint(s.canvas,samples,44100,"wave","#ff965b");
    assert.equal(s.canvas.width,620);
    assert.equal(s.canvas.height,264);
    const peaks=s.bars.filter(b=>b.h>3 && b.color==="#ff965b");
    assert.ok(peaks.length>=20);
    assert.ok(peaks.every(b=>b.x>310*.44 && b.x<310*.56));
    assert.equal(s.labels[0].text,"0s");
    assert.equal(s.labels.at(-1).text,"1.00s");
    assert.equal(s.labels.at(-1).x,309);
  } finally {
    if (previous===undefined) delete globalThis.devicePixelRatio;
    else globalThis.devicePixelRatio=previous;
  }
});

test("spectrogram resolves frequency changes at the appropriate times on a log axis",()=>{
  const rate=44100;
  const audio=signal(rate,1,t=>t<.5?sine(220,t):sine(3000,t));
  const s=surface(500,165);
  paint(s.canvas,audio,rate,"spectrum");
  const {width,height,data}=s.image;
  assert.equal(width,500);
  assert.equal(height,143);
  assert.ok(s.labels.some(l=>l.text.includes("Hz")));
  for (const [x,freq] of [[125,220],[375,3000]]) {
    let strongest=0,row=-1;
    for (let y=0;y<height;y++) {
      const green=data[4*(x+y*width)+1];
      if (green>strongest) {strongest=green;row=y;}
    }
    assert.ok(strongest>180);
    near(row,height*(1-Math.log(freq/40)/Math.log(20000/40)),3);
  }
});

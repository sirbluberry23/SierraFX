// Mono floating-point audio in full-scale units. All rendering is synchronous,
// uses the whole canvas width for time, and needs no AudioContext or GPU.
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const db=x=>20*Math.log10(Math.max(1e-6,x));
const nearestPower=x=>2**Math.round(Math.log2(Math.max(1,x)));

function checkRate(rate) {
  if (!Number.isFinite(rate) || rate<=0) throw new RangeError("Expected a positive sample rate");
}

// Reuse twiddles and the bit-reversed Hann window. Each transform returns
// a view into the same scratch buffer, consumed before the next transform.
const plans=new Map();
function plan(n) {
  if (plans.has(n)) return plans.get(n);
  const re=new Float64Array(n), im=new Float64Array(n);
  const window=new Float64Array(n), reversed=new Uint16Array(n);
  const cos=new Float64Array(n/2), sin=new Float64Array(n/2);
  const mag=new Float64Array(n/2+1);
  for (let i=0,j=0; i<n;i++) {
    reversed[i]=j;
    // Half-sample alignment preserves impulses exactly at either boundary.
    window[i]=.5-.5*Math.cos(2*Math.PI*(j+.5)/n);
    if (i<n/2) {
      cos[i]=Math.cos(2*Math.PI*i/n);
      sin[i]=-Math.sin(2*Math.PI*i/n);
    }
    let bit=n>>1;
    while (bit && (j&bit)) {j^=bit;bit>>=1;}
    j|=bit;
  }

  function fft(samples,start) {
    im.fill(0);
    for (let i=0;i<n;i++) {
      const k=start+reversed[i];
      re[i]=k>=0 && k<samples.length ? (samples[k]||0)*window[i] : 0;
    }
    for (let size=2;size<=n;size*=2) {
      const half=size/2, step=n/size;
      for (let block=0;block<n;block+=size) {
        for (let p=block,t=0;p<block+half;p++,t+=step) {
          const q=p+half;
          const x=cos[t]*re[q]-sin[t]*im[q];
          const y=sin[t]*re[q]+cos[t]*im[q];
          re[q]=re[p]-x; im[q]=im[p]-y;
          re[p]+=x; im[p]+=y;
        }
      }
    }
    // Correct the Hann gain and combine mirrored frequencies.
    const gain=4/n;
    for (let k=0;k<mag.length;k++) mag[k]=gain*Math.sqrt(re[k]*re[k]+im[k]*im[k]);
    mag[0]*=.5;
    mag[n/2]*=.5;
    return mag;
  }

  plans.set(n,fft);
  return fft;
}

function centroid(samples,rate) {
  // Use complete frames when available. For short impacts, adjust the
  // window to the signal length and center the signal in it if necessary.
  const target=clamp(nearestPower(rate*.046),256,8192);
  const n=Math.min(target,Math.max(64,2**Math.floor(Math.log2(samples.length))));
  const fft=plan(n);
  const count=Math.max(1,1+Math.ceil((samples.length-n)/(n/4)));
  const values=new Float64Array(count), energies=new Float64Array(count);
  let maxEnergy=0;
  for (let f=0;f<count;f++) {
    const start=Math.round((samples.length-n)*(count>1?f/(count-1):.5));
    const mag=fft(samples,start);
    let total=0,weighted=0,energy=0;
    for (let k=0;k<mag.length;k++) {
      const m=mag[k];
      total+=m; weighted+=k*m; energy+=m*m;
    }
    maxEnergy=Math.max(maxEnergy,energy);
    energies[f]=energy;
    values[f]=total>0 ? weighted/total*rate/n : 0;
  }
  // Arithmetic mean of magnitude centroids over active frames. Discard
  // silence and tails at least 60 dB below the strongest frame.
  let sum=0,used=0;
  for (let i=0;i<count;i++) if (energies[i]>maxEnergy*1e-6) {
    sum+=values[i];used++;
  }
  return used ? sum/used : 0;
}

export function analyze(samples,rate=44100) {
  checkRate(rate);
  const n=samples.length;
  // Centered 3 ms RMS envelope, including shorter windows at the edges.
  const half=Math.max(1,Math.round(.0015*rate));
  const env=new Float32Array(n);
  let squares=0,peak=0,rolling=0,largest=0,constant=true;
  for (let i=0;i<n+half;i++) {
    if (i<n) {
      const x=samples[i]||0;
      peak=Math.max(peak,Math.abs(x));
      if (x!==samples[0]) constant=false;
      squares+=x*x;rolling+=x*x;
    }
    if (i>2*half) {
      const x=samples[i-2*half-1]||0;
      rolling-=x*x;
    }
    if (i>=half) {
      const count=Math.min(i+1,n)-Math.max(0,i-2*half);
      const e=env[i-half]=Math.max(0,rolling)/count;
      largest=Math.max(largest,e);
    }
  }
  let lo=0,hi=0;
  // Squared 10% and 90% thresholds because the envelope holds mean squares.
  while (lo<n && env[lo]<largest*.01) lo++;
  hi=lo;
  while (hi<n && env[hi]<largest*.81) hi++;
  const rms=n ? Math.sqrt(squares/n) : 0;
  return {
    duration:n/rate, peakDb:db(peak), rmsDb:db(rms),
    attackMs:1000*(hi-lo)/rate, centroidHz:constant ? 0 : centroid(samples,rate)
  };
}

const colorStops=[
  [0, [15,15,24]], [.095,[30,19,49]], [.25,[72,27,92]], [.39,[133,32,88]],
  [.53,[206,46,57]], [.68,[249,102,35]], [.81,[255,177,61]], [.92,[219,230,87]],
  [1,[184,255,116]]
];
const colors=new Uint8ClampedArray(256*3);
for (let i=0,j=1;i<=255;i++) {
  while (i/255>colorStops[j][0]) j++;
  const [lo,a]=colorStops[j-1], [hi,b]=colorStops[j];
  for (let k=0;k<3;k++) colors[3*i+k]=a[k]+(b[k]-a[k])*(i/255-lo)/(hi-lo);
}

// Two STFT resolutions preserve low partials and short high-frequency clicks.
// The overlap is crossfaded in log frequency, with interpolation for narrow
// bands and peak pooling for bands covering multiple bins.
function bin(mag,index,end) {
  const a=Math.floor(index), b=Math.min(mag.length-1,a+1);
  let value=mag[a]+(mag[b]-mag[a])*(index-a);
  for (let k=b;k<=end && k<mag.length;k++) value=Math.max(value,mag[k]);
  return value;
}

function spectrogram(ctx,samples,rate,height,ratio) {
  const physical=ctx.canvas.width;
  const w=Math.min(1050,physical);
  const h=Math.max(1,Math.round(height*ratio));
  const top=Math.min(20000,rate*.5), low=Math.min(40,top/20);
  if (!samples.length) {
    ctx.fillStyle="#0f0f18";
    ctx.fillRect(0,0,physical/ratio,height);
    return {top,low};
  }
  const longN=clamp(nearestPower(rate*.093),512,8192),shortN=longN/4;
  const bass=plan(longN), treble=plan(shortN);
  const bands=new Float32Array(w*h);
  const frequencies=new Float64Array(h+1);
  const mix=new Float64Array(h);
  for (let j=0;j<=h;j++) {
    const hz=low*(top/low)**(j/h);
    frequencies[j]=Math.min(top,hz);
    mix[j]=clamp(Math.log2(hz/260)/1.75,0,1);
  }
  // Long windows move slowly. Sample the bass columns at 12x overlap,
  // interpolate between them, and retain the denser treble time grid.
  const last=Math.max(1,w-1);
  const steps=Math.max(1,Math.min(last,Math.ceil(12*samples.length/longN)));
  const previous=new Float64Array(h),next=new Float64Array(h);
  let position=-1,maximum=0;
  for (let x=0;x<w;x++) {
    const progress=x/last*steps;
    while (position<Math.min(steps,Math.floor(progress)+1)) {
      previous.set(next);
      position++;
      const center=Math.round((position/steps*last+.5)/w*samples.length);
      const spec=bass(samples,center-longN/2);
      for (let j=0;j<h && mix[j]<1;j++) {
        next[j]=bin(spec,frequencies[j]/rate*longN,frequencies[j+1]/rate*longN);
      }
    }
    const fraction=progress-position+1;
    const center=Math.round((x+.5)/w*samples.length);
    const upper=treble(samples,center-shortN/2);
    for (let j=0;j<h;j++) {
      const a=previous[j]+(next[j]-previous[j])*fraction;
      const b=mix[j]===0?0:bin(upper,frequencies[j]/rate*shortN,frequencies[j+1]/rate*shortN);
      const value=a+(b-a)*mix[j];
      maximum=Math.max(maximum,value);
      bands[(h-j-1)*w+x]=value;
    }
  }
  const image=ctx.createImageData(physical,h),pix=image.data;
  // Relative dB for the display only. Numeric levels stay calibrated in dBFS.
  const gain=1/Math.max(1e-6,maximum);
  for (let y=0,i=0;y<h;y++) {
    for (let x=0;x<physical;x++,i+=4) {
      const u=x*(w-1)/Math.max(1,physical-1), col=Math.floor(u);
      const v=bands[y*w+col], b=bands[y*w+Math.min(col+1,w-1)];
      const value=(v+(b-v)*(u-col))*gain;
      const level=value>1e-4?clamp(1+Math.log10(value)/3.65,0,1):0;
      const c=3*Math.round(255*level);
      pix[i]=colors[c];pix[i+1]=colors[c+1];pix[i+2]=colors[c+2];pix[i+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
  return {top,low};
}

function waveform(ctx,samples,width,height,color,ratio) {
  const n=samples.length;
  const center=Math.round(height*.5*ratio)/ratio, gain=Math.max(1,center-5);
  const physical=Math.max(1,Math.round(width*ratio));
  const step=Math.max(2,Math.round((width<390?2:2.5)*ratio));
  const barWidth=Math.max(1,step-Math.max(1,Math.round(.82*ratio)));
  ctx.save();
  ctx.fillStyle=color;
  ctx.globalAlpha=.25;
  ctx.fillRect(0,center,width,1/ratio);
  // A fine envelope keeps isolated clicks visible between the larger bars.
  for (let x=0;x<physical && n;x++) {
    const start=Math.floor(x*n/physical), end=Math.min(n,Math.max(start+1,Math.floor((x+1)*n/physical)));
    let hi=0,lo=0;
    for (let i=start;i<end;i++) {const s=samples[i];if(s>hi) hi=s;if(s<lo) lo=s;}
    ctx.fillRect(x/ratio,center-Math.min(hi,1)*gain,1/ratio,(Math.min(hi,1)-Math.max(-1,lo))*gain);
  }
  for (let x=0;x<physical && n;x+=step) {
    const start=Math.floor(x*n/physical),end=Math.min(n,Math.max(start+1,Math.floor((x+step)*n/physical)));
    let hi=0,lo=0,energy=0;
    for (let i=start;i<end;i++) {
      const s=samples[i];
      if (s>hi) hi=s;
      if (s<lo) lo=s;
      energy+=s*s;
    }
    if (hi===lo) continue;
    const rms=Math.sqrt(energy/(end-start));
    const a=Math.max(-1,lo),b=Math.min(1,hi);
    const top=center-b*gain,bottom=center-a*gain;
    ctx.globalAlpha=.85;
    ctx.fillRect(x/ratio,top,barWidth/ratio,bottom-top);
    ctx.globalAlpha=1;
    const above=Math.min(b,1.38*rms),below=Math.min(-a,1.38*rms);
    ctx.fillRect(x/ratio,center-above*gain,barWidth/ratio,(above+below)*gain);
  }
  ctx.restore();
}

function ticks(duration,width) {
  if (duration<=0) return [0];
  const target=duration/Math.max(2,Math.floor(width/62));
  const base=10**Math.floor(Math.log10(target));
  const step=[1,2,2.5,5,10].map(m=>m*base).find(s=>s>=target*.91) || base*10;
  const list=[0];
  for (let i=1; i*step<duration*.99999; i++) {
    if ((duration-i*step)/duration*width>49) list.push(i*step);
  }
  list.push(duration);
  return list;
}

function grid(ctx,marks,duration,width,height,ratio,spectrum) {
  if (!(duration>0)) return;
  ctx.save();
  ctx.lineWidth=1/ratio;
  const snap=x=>(Math.floor(x*ratio)+.5)/ratio;
  ctx.strokeStyle=spectrum?"rgba(240,240,254,.22)":"rgba(211,224,232,.21)";
  ctx.setLineDash([2,4]);
  ctx.beginPath();
  for (let i=1;i<marks.length-1;i++) {
    const x=snap(marks[i]*width/duration);
    ctx.moveTo(x,2);ctx.lineTo(x,height);
  }
  ctx.stroke();
  if (!spectrum) {
    ctx.setLineDash([2,5]);
    ctx.strokeStyle="rgba(228,237,242,.09)";
    ctx.beginPath();
    for (const fraction of [.25,.75]) {
      const y=snap(height*fraction);
      ctx.moveTo(0,y);ctx.lineTo(width,y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle="rgba(225,235,241,.20)";
    ctx.beginPath();
    ctx.moveTo(0,snap(height*.5));ctx.lineTo(width,snap(height*.5));
    ctx.stroke();
  }
  ctx.restore();
}

function labels(ctx,marks,duration,width,height,graph,bounds) {
  const tiny=width<360;
  ctx.save();
  ctx.font=(tiny?"9px":"10px")+" ui-monospace, SFMono-Regular, Consolas, monospace";
  ctx.fillStyle="rgba(189,200,209,.82)";
  ctx.textBaseline="middle";
  for (let i=0;i<marks.length;i++) {
    const t=marks[i];
    const x=i===0 ? 1 : i===marks.length-1 ? width-1 : t*width/duration;
    ctx.textAlign=i===0?"left":i===marks.length-1?"right":"center";
    const digits=duration<.1 ? 3 : duration<10 ? 2 : 1;
    const text=t===0 ? "0s" : (t>0 && t<.001 ? "<1ms" : t.toFixed(digits)+"s");
    ctx.fillText(text,x,graph+(height-graph)*.58);
  }
  if (bounds) {
    ctx.textAlign="left";
    const fade=ctx.createLinearGradient(0,0,57,0);
    fade.addColorStop(0,"rgba(9,11,19,.58)");
    fade.addColorStop(.72,"rgba(9,11,19,.23)");
    fade.addColorStop(1,"rgba(9,11,19,0)");
    ctx.fillStyle=fade;
    ctx.fillRect(0,0,57,graph);
    ctx.fillStyle="rgba(246,248,254,.9)";
    ctx.shadowColor="rgba(0,0,0,.85)";
    ctx.shadowBlur=3;
    ctx.shadowOffsetY=1;
    const {low,top}=bounds;
    let lastY=Infinity;
    const frequencies=graph>=185 ? [50,100,250,500,1000,2000,5000,10000] : [100,500,2000,10000];
    for (const hz of frequencies) {
      if (hz>top || hz<low) continue;
      const y=graph*(1-Math.log(hz/low)/Math.log(top/low));
      if (y<7 || y>graph-7 || lastY-y<17) continue;
      const label=hz>=1000?hz/1000+" kHz":hz+" Hz";
      ctx.fillText(label,5,y);
      lastY=y;
    }
  }
  ctx.restore();
}

export function paint(canvas,samples,rate=44100,mode="wave",color="#b6f46a") {
  checkRate(rate);
  const box=canvas.getBoundingClientRect();
  const width=box.width,height=box.height;
  if (width<1 || height<1) return;
  const ratio=clamp(globalThis.devicePixelRatio||1,1,3);
  const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
  if (canvas.width!==w) canvas.width=w;
  if (canvas.height!==h) canvas.height=h;
  const ctx=canvas.getContext("2d");
  ctx.save();
  ctx.setTransform(w/width,0,0,h/height,0,0);
  ctx.clearRect(0,0,width,height);
  const graph=Math.max(1,height-(height<142?19:22));
  const spectrum=mode==="spectrum";
  const duration=samples.length/rate;
  const marks=ticks(duration,width);
  let bounds=null;
  if (spectrum) bounds=spectrogram(ctx,samples,rate,graph,ratio);
  grid(ctx,marks,duration,width,graph,ratio,spectrum);
  if (!spectrum) waveform(ctx,samples,width,graph,color,ratio);
  labels(ctx,marks,duration,width,height,graph,bounds);
  ctx.restore();
}

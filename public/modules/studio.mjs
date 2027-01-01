import {bindPrompt} from './prompt.mjs';
import {createTransport} from './transport.mjs';
import {prepareRecording,recordingDuration,validateRecording,recordingWav,sampleLength} from './recording.mjs';
import {icon,esc,button,prompts,markup} from './ui.mjs';
import {render, encodeWav, standalone, usesV3} from './engine.mjs';
import {materials,motions,validSource} from './palette.mjs';
import {examples} from './examples.mjs';
import {textures} from './textures.mjs';
const localSounds=[...textures,...examples];
import {openSession,switchRevision,serialize} from './sessions.mjs';
import {neonExample} from './showcase.mjs';
import {makePair} from './pair.mjs';
import {paint,analyze} from './scope.mjs';

const $=id=>document.getElementById(id), on=(id,fn)=>$(id).onclick=fn;
const rmsRate=44100, neutral=()=>({hardness:.5,space:.5,tightness:.5});
const names=['hardness','space','tightness'], colors=['#ff9a63','#bafa63'];
const studio=$('studio');
studio.innerHTML=markup;
$('model').value='neon';
const writePrompt=bindPrompt($('prompt'),$('clearPrompt'),message,problem);
function setTuning(open){
  $('tuning').hidden=!open;
  $('tune').setAttribute('aria-expanded',String(open));
}
on('tune',()=>setTuning($('tuning').hidden));
const display=$('display');
document.addEventListener('click',e=>{if(!display.contains(e.target))display.open=false});
display.addEventListener('keydown',e=>{
  if(e.key==='Escape'){display.open=false;display.querySelector('summary').focus()}
});
display.addEventListener('focusout',e=>{if(e.relatedTarget&&!display.contains(e.relatedTarget))display.open=false});
function closeDisplay(){
  display.open=false;display.querySelector('summary').focus();
}
on('meters',()=>{
  const show=$('stats0').hidden;
  $('meters').setAttribute('aria-pressed',String(show));
  $('stats0').hidden=$('stats1').hidden=!show;closeDisplay();
});
let current=1,mode='wave',busy=false,decoding=false,connected=false,recording=false,ref=null,session=null;
let toastTimer, redrawTimer, controller, recorder, recordTimer, progressTimer;
let dirty=false;
const makeTake=(patch,macros=neutral(),seed=1)=>{
  const samples=render(patch,macros,seed);
  return {patch,original:structuredClone(patch),macros:{...macros},originalMacros:{...macros},seed,samples,stats:analyze(samples),edited:false};
};
const get=()=>session.takes[current];
function message(text,undo){
  clearTimeout(toastTimer);
  $('toast').textContent=text;$('toast').hidden=false;
  if(undo){
    const action=document.createElement('button');action.textContent='Undo';
    action.onclick=()=>{dismissUndo();undo()};
    $('toast').append(action);
  }
  toastTimer=setTimeout(()=>{$('toast').hidden=true;$('toast').replaceChildren()},undo?5200:3300);
}
function dismissUndo(){
  if(!$('toast').querySelector('button'))return;
  clearTimeout(toastTimer);$('toast').hidden=true;$('toast').replaceChildren();
}
$('prompt').addEventListener('input',dismissUndo);
function problem(s=''){
  $('error').hidden=!s;$('error').textContent=s;
  if(s)$('error').scrollIntoView({block:'nearest',behavior:'smooth'});
}
function modal(title,html){
  $('modalTitle').textContent=title;$('body').innerHTML=html;
  $('dialog').showModal();$('dialog').scrollTop=0;
}
on('dismiss',()=>$('dialog').close());
$('dialog').onclick=e=>{if(e.target===$('dialog')){
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
}};
function draw(i){
  const t=session.takes[i],canvas=$('plot'+i);
  $('length'+i).textContent=t?t.stats.duration.toFixed(2)+' s':'';
  canvas.style.visibility=t?'visible':'hidden';
  $('play'+i).disabled=$('choose'+i).disabled=$('wav'+i).disabled=!t;
  const wait=canvas.parentNode.querySelector('.waiting');wait.hidden=!!t;
  $('take'+i).classList.toggle('pending',!t&&busy&&!!session.takes[i-1]);
  if(!t){wait.textContent=busy?'Listening to A…':'Ready for refinement';$('stats'+i).innerHTML=['Duration','Attack','Centroid','Peak'].map(k=>'<span>'+k+'<strong>—</strong></span>').join('');return}
  paint(canvas,t.samples,rmsRate,mode,colors[i]);
  canvas.setAttribute('aria-label','Take '+'AB'[i]+' '+(mode==='wave'?'waveform':'spectrogram'));
  const {duration,peakDb,centroidHz,attackMs}=t.stats;
  $('stats'+i).innerHTML=[['Duration',duration.toFixed(2)+' s'],['Attack',attackMs.toFixed(1)+' ms'],['Centroid',centroidHz>=1000?(centroidHz/1000).toFixed(2)+' kHz':Math.round(centroidHz)+' Hz'],['Peak',peakDb.toFixed(1)+' dB']].map(([k,v])=>'<span>'+k+'<strong>'+v+'</strong></span>').join('');
}
function select(i){
  if(!session.takes[i])return;
  flush();
  current=i;
  document.body.style.setProperty('--active',colors[i]);
  $('target').textContent='AB'[i];$('target').style.setProperty('--c',colors[i]);
  for(let j=0;j<2;j++){
    $('take'+j).classList.toggle('selected',j===i);
    $('choose'+j).setAttribute('aria-pressed',j===i);
  }
  for(const key of names){$(key).value=Math.round(get().macros[key]*100);showRange(key)}
  $('undo').disabled=busy||!get().edited;
  if(!busy)displayNote();
}
function displayNote(){
  const actual=session.passes?.[current];
  const label={'gemini-4-carbon':'Carbon','gemini-4-neon':'Neon','gemini-helium':'Helium','gemini-3.1-flash-lite':'Flash-Lite'}[actual?.model];
  const modern=usesV3(get().patch);
  const currentOnly=usesV3({layers:get().patch.layers});
  $('renderer').value=modern?'v3':'classic';
  $('renderer').disabled=busy||currentOnly;
  $('engineHelp').textContent=currentOnly?'Water, wind and tone require V3.':'Switch this take locally. No API call.';
  $('source').textContent=session.source+(modern?' · V3':' · Classic')+(label?' · '+label:'')+(actual?.fallback?' (fallback)':actual?.repaired?' (retried)':'');
  $('progress').hidden=true;
  $('again').disabled=busy||recording||decoding;
  $('announce').textContent='Take '+'AB'[current]+' selected.';
}
function present(i=1,keepPlaying=false){
  dismissUndo();
  if(!keepPlaying)stop();
  dirty=false;clearTimeout(redrawTimer);
  $('soundtitle').textContent=(session.takes[1]||session.takes[0]).patch.name;
  $('source').textContent=session.source;

  $('diff').disabled=busy||!session.takes[1];
  $('pair').disabled=!session.takes[1];
  draw(0);draw(1);select(i);
}
function showRange(k){
  $(k+'Out').textContent=$(k).value+'%';$(k).style.setProperty('--fill',$(k).value+'%');
}
function flush(){
  if(!dirty)return;
  clearTimeout(redrawTimer);dirty=false;
  const t=get();t.samples=render(t.patch,t.macros,t.seed);t.stats=analyze(t.samples);t.edited=true;
  $('undo').disabled=busy;draw(current);
}
for(const k of names){
  $(k).oninput=()=>{
    stop();get().macros[k]=Number($(k).value)/100;showRange(k);dirty=true;
    clearTimeout(redrawTimer);redrawTimer=setTimeout(flush,80);
  };
  $(k).onchange=()=>{flush();play(current)};
}
// A native select fires click before committing keyboard and pointer choices.
$('renderer').onchange=()=>{
  if(busy)return;
  audio();stop();flush();
  const t=get();
  if($('renderer').value==='classic' && !usesV3({layers:t.patch.layers})) delete t.patch.engine;
  else t.patch.engine=3;
  dirty=true;flush();displayNote();play(current);
};
on('undo',()=>{
  stop();const t=get();session.takes[current]=makeTake(structuredClone(t.original),t.originalMacros,t.seed);
  present(current);message('Take '+'AB'[current]+' restored');
});
for(const key of ['wave','spectrum']){
  on(key,()=>{mode=key;for(const k of ['wave','spectrum'])$(k).setAttribute('aria-pressed',k===mode);draw(0);draw(1);closeDisplay()});
}

// A single Web Audio transport for direct playback, reference audio and variations.
let paired,activePair=-1;
function highlightPair(index,fraction=0){
  if(activePair!==index){
    for(let n=0;n<2;n++){
      $('take'+n).classList.toggle('audition',index===n);
      $('plot'+n).nextElementSibling.hidden=index!==n;
    }
    activePair=index;
  }
  if(index>=0)$('plot'+index).nextElementSibling.style.left=(100*fraction)+'%';
}
function pairButton(playing){
  $('pair').innerHTML=playing?icon('stop',15)+'Stop both':icon('play',15)+'Play both';
  $('pair').title=playing?'Stop both':'Play both';
  $('pair').setAttribute('aria-label',$('pair').title);
}
const transport=createTransport({
  onStart(i){
    if(i===2){pairButton(true);highlightPair(0);return}
    if(i>=0){
      const b=$('play'+i);
      b.innerHTML=icon('stop',20);b.setAttribute('aria-label','Stop take '+'AB'[i]);
      $('plot'+i).nextElementSibling.hidden=false;
    }else if(i===-2)$('variations').innerHTML=icon('stop',15)+'Stop variations';
    else if(i===-3&&$('hearRef'))$('hearRef').innerHTML=icon('stop',14);
  },
  onProgress(i,fraction){
    if(i===2)return highlightPair(...paired.position(fraction));
    $('plot'+i).nextElementSibling.style.left=100*fraction+'%'},
  onStop(i){
    if(i===2){highlightPair(-1);pairButton(false);return}
    if(i>=0){
      const b=$('play'+i);b.innerHTML=icon('play',21);
      b.setAttribute('aria-label','Play take '+'AB'[i]);
      $('plot'+i).nextElementSibling.hidden=true;
    }else if(i===-2)$('variations').innerHTML=icon('stack')+'Play 5 variations';
    else if(i===-3&&$('hearRef'))$('hearRef').innerHTML=icon('play',15);
  },
  onError(text){if($('dialog').open&&$('editNote'))$('editNote').textContent=text;else message(text)}
});
const {stop,warm:audio,play:sound}=transport;
window.addEventListener('pagehide',e=>e.persisted?stop():transport.destroy());
on('pair',()=>{
  if(transport.index===2){stop();return}
  if(!session.takes[1])return;
  flush();stop();
  paired=makePair(session.takes[0].samples,session.takes[1].samples,rmsRate);
  void sound(paired.samples,2);
});
function play(i,offset=0){
  if(!session.takes[i])return;
  if(i===transport.index && offset===0){stop();return}
  select(i);void sound(get().samples,i,offset);
}
for(let i=0;i<2;i++){
  // Avoid bubbling a detached SVG path into the card's stop handler.
  on('play'+i,e=>{e.stopPropagation();play(i)});
  on('take'+i,e=>{
    if(session.takes[i]&&!e.composedPath().some(t=>t.matches?.('button,canvas'))){stop();select(i)}
  });
  on('choose'+i,()=>{stop();select(i)});
  on('plot'+i,e=>{const rect=e.target.getBoundingClientRect();play(i,Math.max(0,Math.min(.995,(e.clientX-rect.x)/rect.width)))});
  on('wav'+i,()=>{flush();saveWave(session.takes[i],i)});
}
let series=2;
function variations(t){
  const gap=Math.round(.15*rmsRate),n=t.samples.length;
  const joined=new Float32Array((n+gap)*5-gap);
  for(let i=0;i<5;i++)joined.set(render(t.patch,t.macros,series+i),i*(n+gap));
  series+=5;return joined;
}
on('variations',()=>{
  if(transport.index===-2){stop();return}
  audio();flush();sound(variations(get()),-2);
});
document.addEventListener('keydown',e=>{
  if($('dialog').open||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select,[contenteditable]')||e.repeat)return;
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();if(transport.index!==-1)stop();else play(current)}
  if(['a','b'].includes(e.key.toLowerCase()))play('ab'.indexOf(e.key.toLowerCase()));
});

function setBusy(running){
  busy=running;
  if(running)dismissUndo();
  for(const id of ['model','renderer','examples','export','prompt','import','ideas','clearPrompt','record','attach','edit','undo','feedback','again',...names])$(id).disabled=busy;
  for(const b of document.querySelectorAll('#reference button, #reference input'))b.disabled=busy;
  $('diff').disabled=busy||!session.takes[1];
  $('create').disabled=recording;
  $('create').innerHTML=running?'<i class="spin"></i>Cancel':icon('spark',19)+'Generate & refine';
  $('create').setAttribute('aria-label',running?'Cancel generation':'Generate & refine');
  $('create').title=running?'Cancel generation':'Generate & refine';
  if(!running){
    $('announce').textContent='';
    clearInterval(progressTimer);
    $('undo').disabled=!get().edited;
    displayNote();
    if(!session.takes[1])draw(1);
  }
}
function stage(title,detail){
  $('progress').hidden=false;
  $('notetitle').textContent=title;$('comment').textContent=detail;$('announce').textContent=detail;
  clearInterval(progressTimer);
  const started=performance.now();
  progressTimer=setInterval(()=>{$('comment').textContent=detail+' · '+Math.floor((performance.now()-started)/1000)+' s'},1000);
}
function to64(data){
  let raw='';for(let i=0;i<data.length;i+=16384)raw+=String.fromCharCode(...data.subarray(i,i+16384));
  return btoa(raw);
}
function passInfo({model,fallbackFrom,repaired,usage,elapsedMs}){
  return {model,fallback:fallbackFrom,repaired,usage,elapsedMs};
}
async function callAPI(input){
  const started=performance.now();
  const res=await fetch('/api/sound',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...input,mode:$('model').value}),signal:controller.signal});
  const value=await res.json().catch(()=>null);
  if(!res.ok||!value?.patch)throw new Error(value?.error||'Could not reach the sound service. Try again.');
  return {...value,elapsedMs:Math.round(performance.now()-started)};
}
function sampleMix({gain,speed,cutoff}){return {gain,speed,cutoff}}
function hydrate(result,sample){
  const patch={...result.patch,engine:3};
  if(sample)patch.sample=validateRecording({...sample,...result.sampleMix});
  return patch;
}
async function listen(t,prompt,feedback,stage,log){
  const {sample,...patch}=t.patch;
  delete patch.engine;
  const levels=names.map(k=>k+' '+Math.round(t.macros[k]*100)+'%').join(', ');
  return callAPI({
    prompt,stage,log:log.slice(0,600),patch,
    feedback:(feedback+' Current macro settings (50% is neutral): '+levels+'. They will apply unchanged after your revision.').trim(),
    audio:to64(encodeWav(t.samples)),stats:t.stats,
    ...(sample?{sampleDuration:recordingDuration(sample),sampleMix:sampleMix(sample)}:{})
  });
}
async function generate(onlyRefine=false){
  if(busy){controller?.abort();return}
  if(recording||decoding)return;
  problem();flush();stop();
  const prompt=$('prompt').value.trim();
  if(!prompt&&!ref&&!onlyRefine){problem('Describe your effect or attach a short recording.');return}
  const job=new AbortController();controller=job;
  const hybrid=!onlyRefine&&ref&&$('hybrid')?.checked;
  const feedback=onlyRefine?$('feedback').value.trim():'';
  const goal=onlyRefine?prompt||session.prompt:prompt;
  let a=get(),intent=[session.intent,session.note][current]||session.note;
  const models=new Set();
  let finished=0;
  setBusy(true);
  try{
    if(!connected)await health(job.signal);
    job.signal.throwIfAborted();
    if(!connected){problem('No server key is configured. You can still edit, play and export the saved example locally.');return}
    let passes=[onlyRefine?{model:"Selected take"}:null];
    if(!onlyRefine){
      const sample=hybrid?prepareRecording(ref.samples,ref.rate):null;
      if(sample&&recordingDuration(sample)<.01)throw Error('Choose a recording at least 10 milliseconds long.');
      stage('Pass 1 / 2','Gemini is designing the layers and timing…');
      const first=await callAPI({prompt,...(ref?{audio:to64(sample?recordingWav(sample):encodeWav(ref.samples,ref.rate))}:{}),
        ...(sample?{sampleDuration:recordingDuration(sample)}:{})});
      passes[0]=passInfo(first);models.add(first.model);intent=first.critique;a=makeTake(hydrate(first,sample));
      session={source:'Gemini · pass 1',model:first.model,passes,takes:[a,null],intent,note:intent,prompt};
      finished=1;present(0);
    }
    stage(onlyRefine?'Refining selection':'Pass 2 / 2','Gemini is listening and refining the texture and mix…');
    const revised=await listen(a,goal,feedback,'refine',intent);
    const b=makeTake(hydrate(revised,a.patch.sample),a.macros,a.seed);
    passes.push(passInfo(revised));models.add(revised.model);
    session={source:'Gemini · live'+(b.patch.sample?' · Hybrid':''),model:[...models].join(' / '),
      prompt:goal,passes,takes:[a,b],intent,feedback,note:revised.critique};
    present(1,!onlyRefine);$('feedback').value='';
  }catch(e){
    const extra=finished?' Take A is available.':'';
    problem((job.signal.aborted?'Generation cancelled.':e instanceof TypeError?'Connection interrupted. Retry when online.':e.message)+extra);
  }finally{setBusy(false);controller=null}
}
on('create',()=>generate());on('again',()=>generate(true));
$('prompt').onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter')generate()};
$('feedback').onkeydown=e=>{if(e.key==='Enter')generate(true)};

const extras=['An old wooden drawer rattles, scrapes open, and bumps into a soft stop.','A light plastic switch with a crisp double snap and a faint internal spring.','A heavy hardcover book drops flat on a wooden desk, with a little rustle of pages.','A small robot extends a telescoping arm with two servo whirs and a click.','A single distant rumble of thunder rolls through a narrow valley.','A soft, quick swish of fabric as a jacket sleeve moves past a microphone.'];
let surprise=0;
on('ideas',()=>{
  const choices=[...(session.prompt?[['reset','Use current sound’s prompt',session.prompt]]:[]),...prompts];
  modal('Prompt ideas','<div class="suggestions">'+choices.map(([g,label,copy],i)=>
    '<button data-prompt="'+i+'">'+icon(g,19)+'<span><b>'+esc(label)+'</b>'+esc(copy)+'</span></button>'
  ).join('')+button('random','dice','Surprise me','btn',18)+'</div>');
  function insert(copy){
    $('dialog').close();dismissUndo();writePrompt(copy,true);
  }
  for(const b of $('body').querySelectorAll('[data-prompt]'))b.onclick=()=>insert(choices[+b.dataset.prompt][2]);
  on('random',()=>insert(extras[surprise++%extras.length]));
});
async function health(signal){
  try{
    const r=await fetch('/api/sound',{cache:'no-store',signal:signal??AbortSignal.timeout(10000)}),v=await r.json();connected=!!v.ready;

  }catch{connected=false}
  $('connection').title=connected?'Gemini API configured':'Local preview · API key required to generate';
  $('connection').firstElementChild.textContent=$('connection').title;
  $('connection').classList.toggle('local',!connected);
  $('connection').classList.toggle('ok',connected);
}

// Import, save and export. Session files contain parameters, never the reference audio.
function slug(t){return t.patch.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'sound'}
function download(data,filename,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function saveWave(t,i){download(encodeWav(t.samples),slug(t)+'-'+'AB'[i]+'.wav','audio/wav')}
function project(){return serialize(session,current)}
const opt=(id,g,title,caption)=>'<button id="'+id+'" class="export">'+icon(g,22)+'<span><b>'+title+'</b>'+caption+'</span></button>';
on('export',()=>{
  flush();stop();
  const t=get(),hybrid=!!t.patch.sample,code=hybrid?'':standalone(t.patch,t.macros,t.seed);
  modal('Export take '+'AB'[current],'<p>'+esc(t.patch.name)+' · '+t.patch.layers.length+' layers'+(hybrid?' + recording':'')+' · '+t.stats.duration.toFixed(2)+' s</p>'+
    opt('saveW','wave','Download WAV','44.1 kHz · 16-bit mono · Current take')+
    opt('multi','stack','Five variations as WAV','One file with five new renders, separated by 150 ms')+
    (hybrid?'<p class="note">This take contains recorded audio. WAV exports include it. JavaScript and editable sessions are available for synthesized sounds only.</p>':
    opt('saveJ','code','Standalone JavaScript','Self-contained playFoley(context, seed) · '+(new Blob([code]).size/1024).toFixed(1)+' KB')+
    opt('clip','copy','Copy JavaScript','Paste into your web project. No dependencies.')+
    opt('session','folder','Save editable session','JSON · All takes, settings and brief. No reference audio.'))+
    (recording||decoding||ref?'':opt('bounce','loop','Use as reference','Load this WAV into the prompt to build another sound.'))+'<div class="msg" role="status" id="exportMessage"></div>');
  const done=()=>$('exportMessage').textContent='Download requested.';
  on('saveW',()=>{saveWave(t,current);done()});
  on('multi',()=>{download(encodeWav(variations(t)),slug(t)+'-variations.wav','audio/wav');done()});
  if($('bounce'))on('bounce',async()=>{
    $('dialog').close();
    await attach(new Blob([encodeWav(t.samples)],{type:'audio/wav'}));
    if(ref){$('prompt').focus();$('prompt').select();$('reference').scrollIntoView({block:'center'})}
  });
  if(hybrid)return;
  on('saveJ',()=>{download(code,slug(t)+'.js','text/javascript');done()});
  on('clip',async()=>{
    try{await navigator.clipboard.writeText(code);$('exportMessage').textContent='Copied. Call playFoley with your AudioContext in a click handler.'}
    catch{$('exportMessage').innerHTML='<textarea readonly rows="4" id="copyarea"></textarea>';$('copyarea').value=code;$('copyarea').select()}
  });
  on('session',()=>{download(project(),slug(t)+'.sierrafx.json','application/json');done()});
});

function checked(t){
  const p=t.patch;
  function num(v,l,h){if(!Number.isFinite(v)||v<l||v>h)throw Error();return v}
  const str=(v,n)=>{if(typeof v!=='string'||!v||v.length>n)throw Error();return v};
  if(!Array.isArray(p.layers)||p.layers.length<3||p.layers.length>8)throw Error();
  const duration=num(p.duration,.15,5);
  if(p.engine!=null && p.engine!==3 && p.engine!==2)throw Error();
  const patch={...(p.engine===3?{engine:3}:{}),name:str(p.name,72),duration,room:num(p.room,0,1),drive:num(p.drive,0,1),layers:p.layers.map(l=>{
    if(!validSource(l))throw Error();
    return {kind:str(l.kind,10),material:l.material,...(l.motion && l.motion!=='auto'?{motion:l.motion}:{}),label:str(l.label,48),gain:num(l.gain,0,1),start:num(l.start,0,duration),attack:num(l.attack,0,duration),decay:num(l.decay,0,duration),frequency:num(l.frequency,20,18000),endFrequency:num(l.endFrequency,20,18000),texture:num(l.texture,0,1),q:num(l.q,.3,16)};
  })};
  if(!patch.layers.some(l=>l.gain>0))throw Error();
  if(usesV3(patch))patch.engine=3;
  return makeTake(patch,Object.fromEntries(names.map(k=>[k,num(t.macros[k],0,1)])),num(t.seed,-2147483648,2147483647)|0);
}
on('examples',()=>{
  if(recording||decoding||busy)return;
  stop();flush();
  const saved=['airlock','mug','gravel'].map(studioExample);
  modal('Sound examples','<p class="note">Preview free of charge. Loading replaces the current session and reference.</p>'+
    '<h3>Saved Neon sessions</h3>'+
    saved.map(({takes:[a,b]},i)=>'<div class="exampleRow"><button id="sample'+i+'" type="button" aria-label="Preview '+esc(b.patch.name)+'">'+
      icon('play',15)+'<span>'+esc(b.patch.name)+'<small>A / B · '+b.patch.layers.length+' layers in B · '+b.patch.duration.toFixed(2)+' s</small></span></button>'+
      '<button type="button" class="btn" id="load'+i+'" aria-label="Load '+esc(b.patch.name)+'">Load</button></div>').join('')+
    '<h3>Local sounds · V3</h3><p class="note">Load one as A, then edit the layers or use Refine selection to generate B.</p>'+
    localSounds.map(({patch},i)=>'<div class="exampleRow"><button id="hear'+i+'" type="button" aria-label="Play '+esc(patch.name)+'">'+
    icon('play',15)+'<span>'+esc(patch.name)+'<small>'+patch.layers.length+' layers · '+patch.duration.toFixed(2)+' s</small></span></button>'+
    '<button type="button" class="btn" id="use'+i+'" aria-label="Load '+esc(patch.name)+'">Load</button></div>').join('')+
    '<p class="msg" role="status" id="editNote"></p>');
  saved.forEach((example,i)=>{
    on('sample'+i,()=>{
      audio();const {patch,macros,seed}=example.takes[1];
      sound(render(patch,macros,seed),-4);
      $('editNote').textContent='Preview · '+patch.name+' · B';
    });
    on('load'+i,()=>{
      if(busy||recording||decoding)return;
      stop();$('dialog').close();showExample(example);
    });
  });
  localSounds.forEach(({patch,prompt},i)=>{
    on('hear'+i,()=>{
      audio();sound(render({...patch,engine:3}),-4);
      $('editNote').textContent='Preview · '+patch.name;
    });
    on('use'+i,()=>{
      if(busy||recording||decoding)return;
      stop();$('dialog').close();
      const take=makeTake({...structuredClone(patch),engine:3});
      session={takes:[take,null],prompt,source:'Local example',intent:prompt,note:prompt};
      writePrompt(prompt);$('feedback').value='';setReference(null);present(0);problem();
      message('Loaded as A · Open Fine-tune to refine it');
    });
  });
});
on('import',()=>$('json').click());
$('json').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    if(f.size>64000)throw Error();
    const p=JSON.parse(await f.text());
    const loaded=openSession(p,checked);
    if(busy||recording||decoding)return;
    session=loaded.session;
    writePrompt(p.prompt);$('feedback').value=session.feedback||'';if(session.feedback)setTuning(true);setReference(null);
    present(loaded.index);problem();message(session.older?'Opened archive · Switch revisions in View changes':'Session opened');
  }catch{problem('Open a SierraFX session (.sierrafx.json) or a legacy .foley.json file.')}
};
function changes(){
  const [a,b]=session.takes,from=0,to=1;
  const hybrid=!!a.patch.sample;
  const provenance=session.passes?.map((r,i)=>'<p class="note">'+'AB'[i]+' · '+esc(r.model)+(r.fallback?' (fallback from '+esc(r.fallback)+')':r.repaired?' (retried)':'')+(r.elapsedMs?' · '+(r.elapsedMs/1000).toFixed(1)+' s':'')+(r.usage?' · '+r.usage.totalTokenCount.toLocaleString('en-US')+' tokens':'')+'</p>').join('')||'';
  if(!b)return;
  const rows=[];
  if(usesV3(a.patch)!==usesV3(b.patch))rows.push('<tr><td>Engine</td><td>'+(usesV3(a.patch)?'V3':'Classic')+'</td><td>'+(usesV3(b.patch)?'V3':'Classic')+'</td></tr>');
  const label={speed:'Speed',cutoff:'Low-pass (Hz)',duration:'Duration',room:'Room',drive:'Drive',kind:'Source',material:'Material',motion:'Motion',start:'Start',gain:'Gain',attack:'Attack',decay:'Decay',frequency:'Frequency',endFrequency:'End frequency',q:'Resonance',texture:'Texture',hardness:'Hardness',space:'Room size',tightness:'Tightness'};
  function compare(x,y,keys,prefix=''){
    for(const k of keys){
      if(x?.[k]===y?.[k])continue;
      const f=v=>typeof v!=='number'?esc(v??(k==='motion'?'auto':'—')):['start','attack','decay','duration'].includes(k)?+(v*1000).toFixed(3)+' ms':['frequency','endFrequency'].includes(k)?+v.toFixed(1)+' Hz':+v.toFixed(5);
      rows.push('<tr><td>'+esc(prefix)+label[k]+'</td><td>'+f(x?.[k])+'</td><td>'+f(y?.[k])+'</td></tr>');
    }
  }
  if(hybrid)compare(a.patch.sample,b.patch.sample,['gain','speed','cutoff'],'Recording · ');
  compare(a.macros,b.macros,names);compare(a.patch,b.patch,['duration','room','drive']);
  const remaining=b.patch.layers.slice();
  const lines=a.patch.layers.map(x=>{
    const i=remaining.findIndex(y=>y.label.toLowerCase()===x.label.toLowerCase());
    return [x,i===-1?null:remaining.splice(i,1)[0]];
  });
  for(const y of remaining)lines.push([null,y]);
  for(const [x,y] of lines){
    if(x&&y)continue;
    const item=v=>v?esc(v.material)+' · '+Math.round(v.start*1000)+' ms':'—';
    rows.push('<tr><td>'+esc((y||x).label)+(x?' · Removed':' · Added')+'</td><td>'+item(x)+'</td><td>'+item(y)+'</td></tr>');
  }
  for(const [x,y] of lines)if(x&&y){
    compare(x,y,['kind','material','motion','start','gain','attack','decay','frequency','endFrequency','q','texture'],y.label+' · ');
  }
  const tabs=session.older?'<p class="note">This saved run has two revisions. B is showing the '+(session.older.showingMix?'final mix':'earlier texture pass')+'.</p>'+
    button('revision','diff',session.older.showingMix?'Show earlier revision as B':'Show final mix as B','btn'):'';
  const edits='<h3>First pass · A</h3><p class="note">'+esc(session.intent||session.prompt||'Audio reference')+'</p>'+
    '<h3>Refined mix · B</h3><p class="note">'+esc(session.note)+'</p>'+provenance;
  modal('What changed?',tabs+edits+'<h3>'+rows.length+' differences between the current takes</h3>'+
    '<table style="--from:'+colors[from]+';--to:'+colors[to]+'"><thead><tr><th>Parameter</th><th>'+'AB'[from]+'</th><th>'+'AB'[to]+'</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'+
    (hybrid?'':'<details><summary>Session JSON</summary><pre id="raw"></pre></details>')+
    (!provenance&&session.model?'<p class="note">Model · '+esc(session.model)+'</p>':''));
  if(!hybrid)$('raw').textContent=project();
  if(tabs)on('revision',()=>{
    stop();switchRevision(session);$('dialog').close();present(1);
    message(session.older.showingMix?'B · Final mix':'B · Earlier revision');
  });
}
on('diff',()=>{flush();changes()});
const layerControls=[['gain','Level',0,1,.01],['start','Start',0,5,.0001],['frequency','Frequency',20,18000,1],['endFrequency','End frequency',20,18000,1],['attack','Attack',.0001,5,.0001],['decay','Decay',.005,5,.001],['q','Resonance',.3,16,.1],['texture','Texture',0,1,.01]];
on('edit',()=>{
  flush();stop();const t=get(),p=structuredClone(t.patch);
  const val=(k,n)=>['start','attack','decay'].includes(k)?+(n*1000).toFixed(1)+' ms':k.toLowerCase().includes('frequency')?Math.round(n)+' Hz':+n.toFixed(2);
  const picker=(i,k,title,values,current)=>values.length===1?'':'<label>'+title+
    '<select data-source="'+i+'" data-field="'+k+'">'+values.map(v=>'<option value="'+v+'"'+(current===v?' selected':'')+'>'+v[0].toUpperCase()+v.slice(1)+'</option>').join('')+'</select></label>';
  const describe=l=>l.kind+' / '+l.material+(l.motion?' / '+l.motion:'');
  const sources=(l,i)=>'<div class="sources">'+picker(i,'material',l.kind==='noise'?'Noise':'Material',materials[l.kind],l.material)+
    picker(i,'motion','Motion',motions[l.kind],l.motion||'auto')+
    '<button type="button" data-solo="'+i+'" class="btn" aria-label="Solo '+esc(l.label)+'">'+icon('volume',15)+'Solo</button></div>';
  const recorded=p.sample?'<details open><summary>Recording<small>sample / mono</small></summary><div class="layer">'+
    [['gain','Level',0,1,.01],['speed','Speed ×',.4,2,.01],['cutoff','Low-pass (Hz)',100,10000,5]].map(([k,n,l,h,u])=>'<label class="macro"><span>'+n+'<output>'+val(k,p.sample[k])+'</output></span><input type="range" data-i="sample" data-k="'+k+'" min="'+l+'" max="'+h+'" step="'+u+'" value="'+p.sample[k]+'"></label>').join('')+'</div></details>':'';
  const html=recorded+p.layers.map((l,i)=>'<details '+(!i&&!recorded?'open':'')+'><summary>'+esc(l.label)+'<small>'+esc(describe(l))+'</small></summary>'+sources(l,i)+'<div class="layer">'+
    layerControls.map(([k,n,lo,hi,step])=>'<label class="macro"><span>'+n+'<output>'+val(k,l[k])+'</output></span><input type="range" data-i="'+i+'" data-k="'+k+'" min="'+lo+'" max="'+Math.min(hi,['start','attack','decay'].includes(k)?p.duration:hi)+'" step="'+step+'" value="'+l[k]+'"></label>').join('')+'</div></details>').join('');
  modal('Edit take '+'AB'[current],'<p class="note">Preview changes before applying them. Envelopes end at the clip boundary (<span id="clipDuration">'+p.duration+' s</span>).</p><p class="note" id="cutInfo" hidden></p>'+html+
  '<div class="editbar">'+button('preview','play','Preview')+button('apply','check','Apply changes','primary')+'</div><p class="msg" id="editNote"></p>');
  for(const control of $('body').querySelectorAll('[data-source]')){
    control.onchange=()=>{
      const l=p.layers[+control.dataset.source],field=control.dataset.field;
      if(field==='motion'&&control.value==='auto')delete l.motion;
      else l[field]=control.value;
      control.closest('details').querySelector('summary small').textContent=describe(l);
    };
  }
  for(const b of $('body').querySelectorAll('[data-solo]')){
    b.onclick=()=>{
      const i=+b.dataset.solo,l=p.layers[i];
      if(!l.gain||l.start>=p.duration-.005){$('editNote').textContent='This layer is silent. Check its level and start time.';return}
      audio();$('editNote').textContent='Solo · '+l.label;
      // Keep muted layers in their slots so the selected voice keeps its seed.
      const layers=p.layers.map((layer,j)=>j===i?layer:{...layer,gain:0});
      const samples=render({...p,layers,sample:undefined},t.macros,t.seed);
      sound(samples.subarray(Math.max(0,Math.floor((l.start-.03)*rmsRate))),-4);
    };
  }
  function sampleInfo(){
    if(!p.sample)return;
    $('clipDuration').textContent=+p.duration.toFixed(3)+' s';
    $('cutInfo').hidden=recordingDuration(p.sample)/p.sample.speed<=5;
    $('cutInfo').textContent='The slowed recording extends beyond the five-second limit. Its ending will be trimmed.';
  }
  sampleInfo();
  for(const slider of $('body').querySelectorAll('input[type=range]')){
    const {i,k}=slider.dataset;
    const update=()=>slider.style.setProperty('--fill',(100*(+slider.value-slider.min)/(slider.max-slider.min))+'%');
    update();
    slider.oninput=()=>{
      update();(i==='sample'?p.sample:p.layers[i])[k]=+slider.value;
      if(i==='sample'&&k==='speed'){p.duration=sampleLength(p.sample,t.patch.duration);sampleInfo()}
      slider.parentNode.querySelector('output').textContent=val(k,+slider.value);
    };
  }
  function audible(){
    if(p.layers.every(l=>l.gain===0||l.start>=p.duration-.005)){$('editNote').textContent='Keep at least one audible synth layer.';return false}
    $('editNote').textContent='';return true;
  }
  on('preview',()=>{if(audible()){audio();sound(render(p,t.macros,t.seed),-4)}});
  on('apply',()=>{if(!audible())return;if(usesV3(p))p.engine=3;t.patch=p;dirty=true;flush();displayNote();$('dialog').close();message('Layer edits applied')});
});
$('dialog').onclose=()=>{if(transport.index===-4)stop()};
on('guide',()=>modal('How SierraFX works',`
 <p>Describe a sound and choose <b>Generate &amp; refine</b>. Gemini designs take A, listens to the rendered audio, then revises the mix for B. The opening airlock is a saved Neon example. Playing it uses no API credits.</p>
 <h3>Keyboard shortcuts</h3>
 <div class="shortcuts"><span><kbd>Space</kbd> Play or stop</span><span><kbd>A</kbd> <kbd>B</kbd> Listen to a take</span><span><kbd>Esc</kbd> Clear the prompt</span></div>
 <h3>Try the demos</h3>
 <div class="helpDemos">
  <a href="/vault/try.html" target="_blank" rel="noopener">Vault demo<span>Close a vault latch to hear a different strike each time from one exported effect.</span></a>
  <a href="/listen.html" target="_blank" rel="noopener">Blind test<span>Compare Neon and Carbon at matched levels. Choose a favorite before revealing which model made it.</span></a>
 </div>
 <h3>Studio guide</h3>
 <details><summary>Start with a prompt or recording</summary><p>Type a description, choose Prompt ideas, or load a session from Sound examples. Click × or press Escape in the prompt to clear the text. You can record or upload up to five seconds of your own nonmusical audio. Select Mix in this recording to keep an editable recording layer. Mixes with recorded audio export as WAV only.</p></details>
 <details><summary>V3 and Classic</summary><p>V3 gives each material its own attack and decay. Try Water, Wind or Tone in Sound examples. To compare an older sound, select a take and open Fine-tune → Engine. Classic reproduces the original demo. Saved files remember the engine for each take. Older files open in Classic.</p></details>
 <details><summary>Listen and edit</summary><p>Click a waveform to play from that point. Play both leaves a quarter-second gap and keeps your selection. Display includes the spectrogram and meters for duration, attack, spectral centroid and peak level.</p><p>In Edit layers, solo a layer or change its material and motion. Under Fine-tune, adjust strike brightness, room size and decay. Refine selection keeps the selected take as A and asks Gemini for a new B.</p></details>
 <details><summary>Export and reuse a sound</summary><p>Export a WAV, play five local variations, or use a take as an audio reference. Synthesized sounds also export as editable sessions or standalone JavaScript. Changing the seed varies each playback without another API call.</p></details>
 <details><summary>Models and API usage</summary><p>Neon handles both passes by default. Selecting Carbon uses it for both. Auto uses Flash-Lite for A and Helium for B, with Flash-Lite as a fallback. Live requests use API credits. View changes lists the models, timing and token counts.</p></details>
 <details><summary>What leaves the browser?</summary><p>When you generate, the prompt and optional reference go to the server and Gemini. Refinement sends the rendered clip, settings, prompt, measurements and feedback. The app has no database. Google may use free-tier submissions to improve its products. Avoid sensitive recordings. Saved sessions exclude reference audio.</p></details>
`));

function setReference(r){
  ref=r;const area=$('reference');area.hidden=!ref;
  area.innerHTML=ref?button('hearRef','play','Play reference','icon',15)+'<span>Reference · '+(ref.samples.length/ref.rate).toFixed(2)+' s</span><label><input type="checkbox" id="hybrid">Mix in this recording</label>'+button('removeRef','close','Remove reference','icon',15)+'<small id="privacy">Generate sends this audio to Gemini as a guide. Use only your own non-sensitive, nonmusical sounds.</small>':'';
  if(ref){
    const text=$('privacy').textContent;
    $('hybrid').onchange=()=>$('privacy').textContent=$('hybrid').checked?'Gemini will shape the recorded layer. WAV only. The recording stays in generated takes until you replace them or reload.':text;
    on('hearRef',()=>transport.index===-3?stop():sound(ref.samples,-3,0,ref.rate));on('removeRef',()=>{stop();setReference(null)})}
}
async function attach(file){
  if(!file||busy||decoding||recording)return;
  stop();decoding=true;setReference(null);
  for(const id of ['create','again','examples','attach','import','record'])$(id).disabled=true;
  try{
    if(file.size>8*1024*1024)throw Error();
    const ctx=audio(),decoded=await ctx.decodeAudioData(await file.arrayBuffer());
    const rate=22050,n=Math.min(5*rate,Math.round(decoded.duration*rate));
    const offline=new OfflineAudioContext(1,n,rate);
    const src=offline.createBufferSource();src.buffer=decoded;src.connect(offline.destination);src.start(0);
    const clip=await offline.startRendering();
    setReference({samples:clip.getChannelData(0).slice(),rate});problem();
    if(decoded.duration>5.01)message('Using the first five seconds');
  }catch{problem('Use playable audio under 8 MB. Try a short WAV file.')}
  finally{
    decoding=false;
    for(const id of ['create','again','examples','attach','import','record'])$(id).disabled=false;
  }
}
on('attach',()=>$('audioFile').click());
$('audioFile').onchange=e=>{attach(e.target.files[0]);e.target.value=''};
function recordUI(b){
  recording=b;
  $('record').innerHTML=icon(b?'stop':'mic',20);$('record').classList.toggle('rec',b);
  $('record').setAttribute('aria-label',b?'Stop recording':'Record a reference');$('record').title=b?'Stop recording':'Record a reference';
  for(const id of ['create','again','examples','attach','import'])$(id).disabled=b;
}
let pendingMic=0;
on('record',async()=>{
  if(recording){
    if(recorder?.state==='recording')recorder.stop();
    else if(!recorder){recordUI(false);pendingMic++}
    return
  }
  stop();problem();let stream;recorder=null;const request=++pendingMic;
  try{
    recordUI(true);setReference(null);audio();stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    if(request!==pendingMic){stream.getTracks().forEach(t=>t.stop());return}
    const data=[];recorder=new MediaRecorder(stream);
    recorder.ondataavailable=e=>{if(e.data.size)data.push(e.data)};
    recorder.onstop=()=>{
      const type=recorder.mimeType;clearTimeout(recordTimer);stream.getTracks().forEach(t=>t.stop());recordUI(false);
      $('toast').hidden=true;attach(new Blob(data,{type}));
    };
    recorder.start();message('Recording up to 5 seconds. Tap stop to finish.');
    recordTimer=setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},5000);
  }catch{stream?.getTracks().forEach(t=>t.stop());if(request!==pendingMic)return;recordUI(false);problem('Microphone unavailable. Use Upload reference audio or describe the effect instead.')}
});

// Never spend a judge's quota on page load. Label this saved session separately
// from new generations. Use the same audio path as a live or imported take.
// Preserve the two real Neon designs and receipts. Only the playback engine
// changes. An imported unversioned file still uses its original renderer.
function studioExample(id){
  const saved=structuredClone(neonExample(id));
  for(const t of saved.takes)t.patch.engine=3;
  return saved;
}
function showExample(saved,opening=false){
  const loaded=openSession(saved,checked,'Saved example');
  session=loaded.session;
  writePrompt(opening?'':session.prompt);
  $('feedback').value='';setReference(null);problem();present(loaded.index);
}
showExample(studioExample(),true);
let resize;
new ResizeObserver(()=>{clearTimeout(resize);resize=setTimeout(()=>{draw(0);draw(1)},90)}).observe($('plot0'));
health();

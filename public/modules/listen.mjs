import {trials} from './trials.mjs';
import {render} from './engine.mjs';
import {createTransport} from './transport.mjs';
import {icon} from './ui.mjs';

const $=id=>document.getElementById(id);
const name={carbon:'Carbon',neon:'Neon',tie:'Tie'};
const letter=i=>'AB'[i];
const order=()=>Math.random()<.5?['carbon','neon']:['neon','carbon'];
const gap=Math.round(44100*.25);
let current=0,orders=trials.map(order),votes=[],waves,joined;
const cache=new Map();

function compare(trial){
  if(cache.has(trial.id))return cache.get(trial.id);
  const pair={};
  for(const key of ['carbon','neon']){
    const {patch,macros,seed}=trial[key].takes[2];
    const data=render(patch,macros,seed);
    let energy=0,peak=0;
    for(const x of data){energy+=x*x;peak=Math.max(peak,Math.abs(x))}
    pair[key]={data,peak,rms:Math.sqrt(energy/data.length)};
  }
  const target=Math.min(.10,...Object.values(pair).map(x=>.935*x.rms/x.peak));
  const result={};
  for(const [k,x] of Object.entries(pair)){
    const gain=target/x.rms;
    result[k]=x.data.map(y=>y*gain);
  }
  cache.set(trial.id,result);
  return result;
}
function envelope(data){
  let d='';
  const width=180;
  for(let j=0;j<width;j++){
    let peak=0;
    for(let n=Math.floor(j*data.length/width);n<(j+1)*data.length/width;n++)
      peak=Math.max(peak,Math.abs(data[n]));
    const h=Math.max(1,Math.round(28*Math.sqrt(peak)));
    d+='M'+(j*3+1)+' '+(30-h)+' v'+(2*h);
  }
  return '<svg aria-hidden="true" width="540" height="60" viewBox="0 0 540 60" preserveAspectRatio="none"><path d="'+d+'" stroke="currentColor" stroke-width="2" opacity=".93"/></svg><i class="cursor"></i>';
}
function highlight(i,progress=0){
  for(let n=0;n<2;n++){
    const b=$('listen'+n);
    if(!b)continue;
    const active=i===n;
    if(active!==b.classList.contains('active')){
      b.classList.toggle('active',active);
      b.querySelector('span').innerHTML=icon(active?'stop':'play',18);
      b.setAttribute('aria-label',(active?'Stop ':'Play ')+letter(n));
    }
    if(active)b.querySelector('.cursor').style.left=100*Math.max(0,Math.min(1,progress))+'%';
  }
}
const audio=createTransport({
  onStart(i){if(i===2)$('both').textContent='Stop pair';highlight(i===2?0:i)},
  onProgress(i,p){
    if(i<2)return highlight(i,p);
    const at=p*joined.length,second=at-waves[0].length-gap;
    if(at<waves[0].length)highlight(0,at/waves[0].length);
    else if(second>=0)highlight(1,second/waves[1].length);
    else highlight(-1);
  },
  onStop(){highlight(-1);$('both').textContent='Play both'},
  onError(msg){$('notice').textContent=msg}
});
function play(i){
  $('notice').textContent='';
  if(audio.index===i||(audio.index===2&&$('listen'+i)?.classList.contains('active')))return audio.stop();
  audio.play(i===2?joined:waves[i],i);
}
function save(trial,model){
  const session={...trial[model],selected:2};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(session,null,2)],{type:'application/json'}));
  a.download=trial.id+'-'+model+'.sierrafx.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
}
function metrics(session,key){
  // USD per million standard tokens at the time of this comparison.
  const unit=key==='carbon'?4:3;
  let time=0,cost=0;
  for(const {elapsedMs,usage:u} of session.passes){
    time+=elapsedMs;
    cost+=unit*(u.promptTokenCount-.95*(u.cachedContentTokenCount||0)+5*(u.candidatesTokenCount+u.thoughtsTokenCount))/1e6;
  }
  return (time/1000).toFixed(1)+' s · ~$'+cost.toFixed(3);
}
function draw(){
  audio.stop();
  const trial=trials[current],models=orders[current],vote=votes[current];
  const count=votes.filter(Boolean).length;
  $('notice').textContent='';
  $('cases').innerHTML=trials.map((t,i)=>'<button aria-pressed="'+(i===current)+'">'+(votes[i]?icon('check',15):'')+t.name+'</button>').join('');
  Array.from($('cases').children).forEach((b,i)=>b.onclick=()=>{current=i;draw()});
  $('caseName').textContent=trial.name;
  $('brief').textContent=trial.carbon.prompt;
  const pair=compare(trial);
  waves=models.map(m=>pair[m]);
  joined=new Float32Array(waves[0].length+gap+waves[1].length);
  joined.set(waves[0]);joined.set(waves[1],waves[0].length+gap);
  $('players').innerHTML=waves.map((x,i)=>{
    const k=models[i];
    const reveal=vote?'<div class="who"><strong>'+name[k]+(vote===k?' · Your pick':'')+'</strong><small>'+metrics(trial[k],k)+'</small><button id="save'+i+'" aria-label="Save '+name[k]+' session">'+icon('download',15)+'Save session</button></div>':'';
    return '<div class="deck"><button id="listen'+i+'" class="listen" aria-label="Play '+letter(i)+'"><span>'+icon('play',18)+'</span><strong>'+letter(i)+'</strong><span class="envelope">'+envelope(x)+'</span></button>'+reveal+'</div>';
  }).join('');
  models.forEach((k,i)=>{
    $('listen'+i).onclick=()=>play(i);
    if(vote)$('save'+i).onclick=()=>save(trial,k);
  });
  $('ballot').hidden=!!vote;
  $('result').hidden=!vote;
  $('tally').textContent=count+' of 3 compared';
  if(vote){
    const left=trials.findIndex((_,i)=>!votes[i]);
    $('result').innerHTML='<span>'+(vote==='tie'?'You called a tie.':'You chose '+name[vote]+'.')+'</span><button id="advance">'+(left<0?'Start over':'Next sound →')+'</button>';
    $('advance').onclick=()=>{if(left<0)return reset();current=left;draw()};
    if(left<0)$('tally').textContent=['carbon','neon','tie'].map(k=>name[k]+' '+votes.filter(v=>v===k).length).join(' · ');
  }
}
function reset(){votes=[];orders=trials.map(order);current=0;draw()}
$('reset').onclick=reset;
$('both').onclick=()=>play(2);
for(const b of $('ballot').children)b.onclick=()=>{
  const choice=b.dataset.pick;
  votes[current]=choice==='tie'?'tie':orders[current][Number(choice)];draw();
};
window.addEventListener('pagehide',e=>e.persisted?audio.stop():audio.destroy());
draw();

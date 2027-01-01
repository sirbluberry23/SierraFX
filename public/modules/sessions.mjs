// Two-take studio. Earlier sessions may contain an extra intermediate render.
// Keep that take and its metadata intact when switching views or saving again.
const cleanText=x=>typeof x==='string'?x.slice(0,500):'';
function receipt(x){
  if(!x||typeof x.model!=='string')return {model:'Saved take'};
  const r={model:cleanText(x.model)};
  if(typeof x.fallback==='string')r.fallback=cleanText(x.fallback);
  if(x.repaired===true)r.repaired=true;
  if(Number.isSafeInteger(x.elapsedMs)&&x.elapsedMs>0)r.elapsedMs=x.elapsedMs;
  if(Number.isSafeInteger(x.usage?.totalTokenCount)&&x.usage.totalTokenCount>=0){
    const names=['promptTokenCount','cachedContentTokenCount','candidatesTokenCount','thoughtsTokenCount','totalTokenCount'];
    r.usage=Object.fromEntries(names.filter(k=>Number.isSafeInteger(x.usage[k])&&x.usage[k]>=0).map(k=>[k,x.usage[k]]));
  }
  return r;
}
export function openSession(p,check,source='Imported'){
  if(!p||![1,2].includes(p.foleyloop)||!Array.isArray(p.takes)||p.takes.length!==p.foleyloop+1||
    typeof p.prompt!=='string'||typeof p.note!=='string'||p.prompt.length>900||!p.takes[0]||
    (p.takes[2]&&!p.takes[1]))throw Error('Invalid session');
  const takes=p.takes.map(t=>t?check(t):null);
  const passes=Array.isArray(p.passes)?takes.map((_,i)=>receipt(p.passes[i])):undefined;
  const hasMix=!!takes[2], active=hasMix&&p.selected!==1?2:1,other=active===2?1:2;
  const captions=['',cleanText(p.note),cleanText(p.mixNote)||cleanText(p.note)];
  const s={source,prompt:p.prompt,intent:cleanText(p.intent),feedback:cleanText(p.feedback),
    model:cleanText(p.model),note:captions[active],takes:[takes[0],takes[active]],passes:passes&&[passes[0],passes[active]]};
  if(hasMix)s.older={showingMix:active===2,take:takes[other],note:captions[other],pass:passes?.[other]};
  return {session:s,index:p.selected>0&&takes[active]?1:0};
}
export function switchRevision(s){
  const o=s.older;
  if(!o)return;
  [s.takes[1],o.take]=[o.take,s.takes[1]];
  [s.note,o.note]=[o.note,s.note];
  if(s.passes)[s.passes[1],o.pass]=[o.pass,s.passes[1]];
  o.showingMix=!o.showingMix;
}
export function serialize(s,index){
  const {prompt,model,intent,feedback,older:o}=s;
  let {note,passes,takes}=s;
  if(takes.some(t=>t?.patch.sample))throw Error('Recorded layers export as audio only.');
  let mixNote,selected=index;
  if(o){
    const slot=o.showingMix?1:2;
    takes=takes.slice();takes.splice(slot,0,o.take);
    if(passes){passes=passes.slice();passes.splice(slot,0,o.pass)}
    mixNote=o.showingMix?note:o.note;
    if(o.showingMix){note=o.note;if(index===1)selected=2}
  }
  return JSON.stringify({foleyloop:o?2:1,passes,mixNote,prompt,model,note,intent,feedback,selected,
    takes:takes.map(t=>t&&({patch:t.patch,macros:t.macros,seed:t.seed}))},null,2);
}

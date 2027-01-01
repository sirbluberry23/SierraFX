import {generate,defaultModel,defaultMode,fixedModels as fixed} from './gemini.mjs';
// Requests can choose a preset, never an upstream URL or arbitrary model.
const {quick,helium:critic}=fixed;
const recent=new Map();
function allow(id) {
  const now=Date.now();
  if(recent.size>2000) for(const [k,v] of recent) if(v.until<now) recent.delete(k);
  const old=recent.get(id);
  if(!old || now>old.until) {recent.set(id,{n:1,until:now+60000});return true}
  return ++old.n<=12;
}
function json(obj,status=200){
  return Response.json(obj,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
}
export async function api(req,env) {
  let model=env.GEMINI_MODEL||defaultModel;
  if(req.method==='GET')return json({ready:!!env.GEMINI_API_KEY,model});
  if(req.method!=='POST')return json({error:'POST a sound brief.'},405);
  if(req.headers.get('sec-fetch-site')==='cross-site'||!/^application\/json\b/.test(req.headers.get('content-type')||''))
    return json({error:'Use the SierraFX request form.'},403);
  if(!allow(req.headers.get('cf-connecting-ip')||'local'))return json({error:'Too many requests. Try again in a minute.'},429);
  const limit=1400000;
  if(Number(req.headers.get('content-length'))>limit)return json({error:'Use a shorter audio sample.'},413);
  let order;
  try{
    const reader=req.body.getReader(), decoder=new TextDecoder();
    let size=0, data='';
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      if((size+=value.byteLength)>limit){await reader.cancel();return json({error:'Use a shorter audio sample.'},413)}
      data+=decoder.decode(value,{stream:true});
    }
    order=JSON.parse(data+decoder.decode());
  }catch{return json({error:'Could not read the request.'},400)}
  if(!order || typeof order.prompt!=='string'||order.prompt.length>1000||typeof (order.feedback??'')!=='string'
  ||(order.feedback||'').length>1000|| (order.patch && (!Array.isArray(order.patch.layers)||order.patch.layers.length>10||JSON.stringify(order.patch).length>16000))
  ||JSON.stringify(order.stats??null).length>1800||(order.audio && typeof order.audio!=='string')){
    return json({error:'Invalid sound brief or audio.'},400)
  }
  const mode=order.mode===undefined?defaultMode:order.mode;
  if(typeof mode!=='string'||(mode!=='auto'&&!Object.hasOwn(fixed,mode)))return json({error:'Select a supported Gemini model.'},400);
  const automatic=!env.GEMINI_MODEL&&mode==='auto';
  if(!env.GEMINI_MODEL){
    model=automatic?(order.patch&&order.stage!=='mix'?critic:quick):fixed[mode];
  }
  try{
    try {
      const result=await generate(order,env.GEMINI_API_KEY,model,{automatic});
      return json({...result,model});
    } catch (e) {
      // A validation failure gets exactly one correction on the same Lite
      // model. This does not retry upstream quota or policy rejections.
      if(!env.GEMINI_MODEL && model===quick && e.repairable && !req.signal?.aborted){
        const retry=await generate(order,env.GEMINI_API_KEY,model,{retry:true});
        return json({...retry,model,repaired:true});
      }
      // Carbon and Neon never cross over to another model, including on timeout.
      const fallback=automatic?quick:(env.GEMINI_MODEL===quick?'gemini-4-hydrogen':null);
      if(!(automatic?[429,502,503,504]:[503,504]).includes(e.status)||!fallback||
          model===fallback||!env.GEMINI_API_KEY||req.signal?.aborted)throw e;
      const result=await generate(order,env.GEMINI_API_KEY,fallback,{retry:true});
      return json({...result,model:fallback,fallbackFrom:model});
    }
  }catch(err){
    return [400,402,429,502,503,504].includes(err?.status)?json({error:err.message},err.status):json({error:'The request failed. Check your connection and try again.'},502);
  }
}

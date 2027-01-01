// Portable-server integration tests. All HTTP traffic stays on loopback.
// The server's outgoing fetch is replaced before the first request.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { once } from 'node:events';
import { server } from '../server.mjs';
import { defaultModel } from '../api/gemini.mjs';
import { markup } from '../public/modules/ui.mjs';
import { latch } from '../public/modules/factory.mjs';
import { render, encodeWav } from '../public/modules/engine.mjs';
import { analyze } from '../public/modules/scope.mjs';

const host='127.0.0.1';
const primary='gemini-3.1-flash-lite';
const fakeKey='sierrafx-test-placeholder';
const prompt='A heavy metal latch catches with a quiet click.';
const patch={...latch,layers:latch.layers.slice(0,4)};
const critique='The latch catches with a short metallic snap.';
let now=Date.now(), calls, replies;
const env=process.env;

before(async()=>{
  server.listen(0,host);
  await once(server,'listening');
});

after(async()=>{
  process.env=env;
  await new Promise(resolve=>server.close(resolve));
});

beforeEach(t=>{
  // Isolate cases from the process-local one-minute request counter.
  now+=61_000;
  t.mock.method(Date,'now',()=>now);
  process.env={GEMINI_API_KEY:fakeKey,GEMINI_MODEL:primary};
  calls=[];
  replies=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,options});
    if (!replies.length) throw Error('Unexpected upstream request');
    return replies.shift();
  });
});

function local(path,{method='GET',headers={},body,chunked=false}={}) {
  return new Promise((resolve,reject)=>{
    const req=request({host,port:server.address().port,path,method,headers,agent:false},res=>{
      const chunks=[];
      res.on('data',chunk=>chunks.push(chunk));
      res.on('error',reject);
      res.on('end',()=>resolve({
        status:res.statusCode,headers:res.headers,text:Buffer.concat(chunks).toString('utf8')
      }));
    });
    req.setTimeout(5_000,()=>req.destroy(Error('Local HTTP timeout')));
    req.on('error',reject);
    if (chunked) {
      req.write(body.slice(0,4096));
      req.end(body.slice(4096));
    } else req.end(body);
  });
}

async function api(status,order,options={}) {
  const result=await local('/api/sound',{
    method:order===undefined?'GET':'POST',
    body:typeof order==='string'?order:JSON.stringify(order),
    ...options,
    headers:{'content-type':'application/json',...options.headers}
  });
  assert.equal(result.status,status,result.text.slice(0,180));
  assert.match(result.headers['content-type'],/^application\/json/);
  assert.equal(result.headers['cache-control'],'no-store');
  assert.ok(result.headers['x-content-type-options'].split(', ').includes('nosniff'));
  assert.equal(result.text.includes(fakeKey),false);
  const value=JSON.parse(result.text);
  if (status>=400) {
    assert.equal(typeof value.error,'string');
    assert.ok(value.error.length);
    assert.equal(value.error.includes(prompt),false);
  }
  return value;
}

const completion=(design=patch,note=critique)=>Response.json({candidates:[{
  finishReason:'STOP',content:{parts:[{text:JSON.stringify({patch:design,critique:note})}]}
}]});
const failure=status=>new Response('Internal details '+fakeKey+' '+prompt,{status});

test('ships the page, styling, icon and complete module graph with correct media types',async()=>{
  for (const [path,mime] of [
    ['/','text/html'],['/listen.html','text/html'],['/listen.css','text/css'],['/vault/try.html','text/html'],['/vault/vault.js','text/javascript'],['/vault/mechanism.js','text/javascript'],['/studio.css','text/css'],['/favicon.svg','image/svg+xml'],
    ...['studio','ui','prompt','showcase','pair','sessions','scope','engine','classic','v3','textures','factory','recording','transport','sessions','featured','listen','trials','examples','palette'].map(name=>['/modules/'+name+'.mjs','text/javascript'])
  ]) {
    const res=await local(path);
    assert.equal(res.status,200,path);
    assert.equal(res.headers['content-type'].split(';')[0],mime);
    assert.equal(res.headers['x-content-type-options'],'nosniff');
    assert.match(res.headers['content-security-policy'],/default-src 'self'/);
    assert.ok(res.text.length>0);
    if (path==='/') {
      assert.match(res.text,/SierraFX — Sound design with Gemini\./);
      assert.match(res.text,/\/modules\/studio\.mjs/);
    }
  }
  const head=await local('/studio.css',{method:'HEAD'});
  assert.equal(head.status,200);
  assert.equal(head.text,'');
  for (const path of ['/server.mjs','/api/handler.mjs','/package.json','/missing.css']) {
    assert.equal((await local(path)).status,404,path);
  }
  assert.equal((await local('/',{method:'POST'})).status,405);
  assert.equal(calls.length,0);
});

test('readiness reflects configuration and an unconfigured design fails locally',async()=>{
  delete process.env.GEMINI_API_KEY;
  assert.deepEqual(await api(200),{ready:false,model:primary});
  await api(503,{prompt});
  process.env.GEMINI_API_KEY=fakeKey;
  assert.deepEqual(await api(200),{ready:true,model:primary});
  assert.equal(calls.length,0);
});

test('rejects unsupported methods, origins, formats and oversized requests before Gemini',async()=>{
  await api(405,undefined,{method:'PUT'});
  await api(403,{prompt},{headers:{'sec-fetch-site':'cross-site'}});
  await api(403,{prompt},{headers:{'content-type':'text/plain'}});
  await api(400,'{');
  await api(400,{prompt:'x'.repeat(1001)});
  await api(400,{prompt,patch});
  await api(400,{prompt,audio:'AAAA'});
  const oversized=JSON.stringify({prompt,audio:'A'.repeat(1_400_001)});
  await api(413,oversized);
  await api(413,oversized,{chunked:true});
  assert.equal(calls.length,0);
});

test('real rendering, 16-bit mono WAV and measurements survive the entire listening pass',async()=>{
  const feedback='Soften the initial click.';
  const revision=structuredClone(patch);
  revision.layers[0].gain=.22;
  replies.push(completion(),completion(revision,'I reduced the first strike.'));
  const design=await api(200,{prompt});
  assert.deepEqual(design,{patch,critique,model:primary});
  const samples=render(design.patch);
  const stats=analyze(samples);
  const wav=Buffer.from(encodeWav(samples));
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.toString('ascii',8,12),'WAVE');
  assert.equal(wav.readUInt16LE(20),1);
  assert.equal(wav.readUInt16LE(22),1);
  assert.equal(wav.readUInt32LE(24),44100);
  assert.equal(wav.readUInt16LE(34),16);
  assert.equal(wav.readUInt32LE(40),samples.length*2);
  assert.ok(wav.subarray(44).some(Boolean));
  assert.ok(stats.centroidHz>0 && stats.peakDb>-120);
  const audio=wav.toString('base64');
  const refined=await api(200,{prompt,feedback,patch:design.patch,audio,stats,stage:'refine'},{chunked:true});
  assert.deepEqual(refined.patch,revision);
  assert.ok(render(refined.patch).some((value,i)=>value!==samples[i]));
  assert.equal(calls.length,2);
  for (const {url,options} of calls) {
    assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/'+primary+':generateContent');
    assert.equal(options.method,'POST');
    assert.equal(options.headers['x-goog-api-key'],fakeKey);
    assert.equal(options.body.includes(fakeKey),false);
  }
  const first=JSON.parse(calls[0].options.body).contents[0].parts;
  assert.equal(first.length,1);
  assert.deepEqual(JSON.parse(first[0].text),{prompt});
  const second=JSON.parse(calls[1].options.body).contents[0].parts;
  assert.equal(second.length,2);
  assert.equal(second[0].inlineData.mimeType,'audio/wav');
  assert.deepEqual(Buffer.from(second[0].inlineData.data,'base64'),wav);
  assert.deepEqual(JSON.parse(second[1].text),{prompt,feedback,patch,stats});
});

test('a 503 switches to the fallback exactly once and reports the model used',async()=>{
  replies.push(failure(503),completion());
  const result=await api(200,{prompt});
  assert.equal(result.model,'gemini-4-hydrogen');
  assert.deepEqual(result.patch,patch);
  assert.equal(calls.length,2);
  assert.ok(calls[0].url.endsWith('/'+primary+':generateContent'));
  assert.ok(calls[1].url.endsWith('/gemini-4-hydrogen:generateContent'));
  process.env.GEMINI_MODEL=defaultModel;
  replies.push(failure(503));
  await api(503,{prompt});
  assert.equal(calls.length,3);
});

test('quota and invalid upstream data return safe errors without retry, then recover',async()=>{
  replies.push(failure(429),Response.json({candidates:[]}),completion());
  await api(429,{prompt});
  assert.equal(calls.length,1);
  await api(502,{prompt});
  assert.equal(calls.length,2);
  assert.deepEqual((await api(200,{prompt})).patch,patch);
  assert.equal(calls.length,3);
});

test('local request cap follows the connection and expires after one minute',async()=>{
  for (let i=0;i<12;i++) {
    replies.push(completion());
    await api(200,{prompt});
  }
  await api(429,{prompt},{headers:{'cf-connecting-ip':'192.0.2.11'}});
  assert.equal(calls.length,12);
  assert.equal((await api(200)).ready,true);
  now+=61_000;
  replies.push(completion());
  await api(200,{prompt});
  assert.equal(calls.length,13);
});

test('Auto routes the combined revision to Helium and preserves the legacy mix route and fallback',async()=>{
  delete process.env.GEMINI_MODEL;
  const revision=structuredClone(patch);revision.layers[1].gain=.88;
  const audio=Buffer.from(encodeWav(render(patch))).toString('base64');
  replies.push(completion(),completion(revision),completion(),failure(429),completion(revision),failure(429),completion(),completion());
  assert.equal((await api(200,{prompt,mode:'auto'})).model,primary);
  assert.equal((await api(200,{prompt,mode:'auto',patch,audio,stage:'refine'})).model,'gemini-helium');
  assert.equal((await api(200,{prompt,mode:'auto',patch,audio,stage:'mix'})).model,'gemini-3.1-flash-lite');
  const res=await api(200,{prompt,mode:'auto',patch,audio});
  assert.equal(res.model,primary);assert.equal(res.fallbackFrom,'gemini-helium');
  await api(429,{prompt,mode:'helium'});
  assert.equal((await api(200,{prompt,mode:'quick'})).model,'gemini-3.1-flash-lite');
  assert.equal((await api(200,{prompt,mode:'helium'})).model,'gemini-helium');
  assert.equal(calls.length,8);
});

test('Flash-Lite corrects a rejected texture pass once, on the same model',async()=>{
  delete process.env.GEMINI_MODEL;
  const audio=Buffer.from(encodeWav(render(patch))).toString('base64');
  const revised=structuredClone(patch);
  revised.layers[1].motion='scrape';
  const order={prompt,patch,audio,mode:'quick',stage:'texture'};
  replies.push(completion(patch),completion(revised));
  const r=await api(200,order);
  assert.equal(r.repaired,true);
  assert.equal(r.model,primary);
  assert.equal(r.patch.layers[1].motion,'scrape');
  assert.equal(calls.length,2);
  assert.equal(calls[0].url,calls[1].url);
  assert.match(JSON.parse(calls[1].options.body).systemInstruction.parts[0].text,/previous request/);
  replies.push(completion(patch),completion(patch));
  await api(502,order);
  assert.equal(calls.length,4);
  replies.push(failure(429));
  await api(429,order);
  assert.equal(calls.length,5);
});

test('the studio starts on Neon and still offers Carbon',()=>{
  const picker=markup.match(/<select\b[^>]*id="model"[^>]*>([\s\S]*?)<\/select>/)?.[1];
  assert.ok(picker);
  const choices=[...picker.matchAll(/<option\b[^>]+>/g)].map(([tag])=>({
    value:tag.match(/value="([^"]+)"/)?.[1],selected:/\bselected\b/.test(tag)
  }));
  assert.ok(choices.some(o=>o.value==='carbon'));
  const defaults=choices.filter(o=>o.selected);
  assert.deepEqual((defaults.length?defaults:choices.slice(0,1)).map(o=>o.value),['neon']);
});

test('Neon by default and explicit Neon or Carbon use the same budget for A and B',async()=>{
  delete process.env.GEMINI_MODEL;
  assert.deepEqual(await api(200),{ready:true,model:'gemini-4-neon'});
  const audio=Buffer.from(encodeWav(render(patch))).toString('base64');
  const revision=structuredClone(patch);revision.layers[1].gain=.88;
  for(const mode of [undefined,'carbon','neon']){
    const start=calls.length;
    replies.push(completion(),completion(revision));
    for(const spec of [{},{audio,patch,stage:'refine'}]){
      const output=await api(200,{prompt,mode,...spec});
      const name='gemini-4-'+(mode??'neon');
      assert.equal(output.model,name);
      const last=calls.at(-1);
      assert.ok(last.url.endsWith('/'+name+':generateContent'));
      const cfg=JSON.parse(last.options.body).generationConfig;
      assert.equal(cfg.thinkingConfig.thinkingLevel,'MEDIUM');
      assert.equal(cfg.maxOutputTokens,6144);
    }
    assert.equal(calls.length-start,2);
  }
});

test('fixed paid models never silently switch, retry, or accept arbitrary model identifiers',async()=>{
  delete process.env.GEMINI_MODEL;
  for(const mode of ['carbon','neon']){
    for(const status of [402,503,429]){
      replies.push(failure(status));
      await api(status,{mode,prompt});
    }
  }
  await api(400,{mode:'__proto__',prompt});
  await api(400,{mode:'gemini-4-unlisted',prompt});
  assert.equal(calls.length,6);
});
test('keep only numeric usage counters, no provider details',async()=>{
  delete process.env.GEMINI_MODEL;
  const u={promptTokenCount:1030,candidatesTokenCount:530,thoughtsTokenCount:123,totalTokenCount:1683};
  replies.push(Response.json({...await completion().json(),usageMetadata:{...u,anyPrivateText:'no'}}));
  const r=await api(200,{prompt});
  assert.deepEqual(r.usage,u);
});

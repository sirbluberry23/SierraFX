// Portable Node entry point. Static assets and the live handler are the same
// as in the hosted Worker. No package installation required on Node 22+.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { api } from './api/handler.mjs';
const base=fileURLToPath(new URL('./public/',import.meta.url));
const types={'.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};
export const server=createServer(async(req,res)=>{
  const send=(status,text,opts={})=>{res.writeHead(status,{'x-content-type-options':'nosniff','Referrer-Policy':'no-referrer',...opts});res.end(text)};
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/api/sound'){
      const headers=new Headers(req.headers);
      headers.set('cf-connecting-ip',req.socket.remoteAddress||'local');
      const request=new Request(url,{method:req.method,headers,body:['GET','HEAD'].includes(req.method)?undefined:req,duplex:'half'});
      const result=await api(request,process.env);
      return send(result.status,Buffer.from(await result.arrayBuffer()),Object.fromEntries(result.headers));
    }
    if(!['GET','HEAD'].includes(req.method))return send(405,'Method not allowed');
    const path=resolve(base,url.pathname==='/'?'index.html':'.'+decodeURIComponent(url.pathname));
    if(!path.startsWith(base)||!Object.hasOwn(types,extname(path)))return send(404,'Not found');
    const data=await readFile(path);
    send(200,data,{'Content-Type':types[extname(path)],'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});
  }catch(e){send(e.code==='ENOENT'?404:400,'Request unavailable')}
});
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT)||8080;
  server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('SierraFX listening on port '+port));
}

import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex'),target='/nonblock-stage-assets.json';
// Only an exact private warm preview grant may read the non-self-listed shell manifest.
// No network access to other routes is granted during this one-shot scope.
export function previewManifestGate(bytes,pin,swCheck){
 assert(Buffer.isBuffer(bytes)&&sha(bytes)===pin,'Exact preview manifest bytes required');if(swCheck)assert(Buffer.isBuffer(swCheck.bytes)&&sha(swCheck.bytes)===swCheck.pin,'Exact sealed service-worker bytes required');let current;
 return Object.freeze({
  begin(){assert(!current,'Overlapping manifest preview grant');const state={reads:0,serviceWorkerChecks:[],rejected:[]};current=state;return {close(){assert(current===state,'Changed preview lease');current=undefined;return {reads:state.reads,serviceWorkerChecks:[...state.serviceWorkerChecks],rejected:[...state.rejected],manifestSha256:pin};},read(){return {reads:state.reads,serviceWorkerChecks:[...state.serviceWorkerChecks],rejected:[...state.rejected],manifestSha256:pin};}};},
  handle(req,res){const url=new URL(req.url,'http://localhost'),isManifest=url.pathname===target;if(!current&&!isManifest)return false;
   if(current&&req.method==='GET'&&req.url===target&&url.pathname===target&&current.reads===0){current.reads++;res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'}).end(bytes);return true;}
   if(current&&swCheck&&req.method==='GET'&&req.url==='/sw-m5.js'&&current.serviceWorkerChecks.length===0){current.serviceWorkerChecks.push({path:req.url,sha256:swCheck.pin,requestHeader:req.headers?.['service-worker']??null});res.writeHead(200,{'content-type':'text/javascript','cache-control':'no-store'}).end(swCheck.bytes);return true;}
   if(current)current.rejected.push({method:req.method,url:req.url});res.writeHead(403,{'cache-control':'no-store'}).end();return true;
  }
 });
}
export async function withPreviewManifest(context,gate,grant){
 const lease=gate.begin();
 try{await context.setOffline(false);const result=await grant();const proof=lease.read();assert.deepEqual([proof.reads,proof.rejected],[1,[]],'Unexpected warm preview network requests');return {result,proof};}
 finally{try{await context.setOffline(true);}finally{lease.close();}}
}

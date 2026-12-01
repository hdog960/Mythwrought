// S78 renderer-facing packed GPU residency. No shader, mesh or draw claim.
// Counts original CPU peak + inspected copy + live/staged GPU + bounded
// readback scratch against the existing AW caps. No retained CPU mirror.
const CAP=2097152,SECTION=884736,MAX=96000,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createPackedSectionResidency(gl,{verifyCurrent,byteCap=CAP,sectionCap=SECTION}={}){
 if(!gl||typeof gl.getBufferSubData!=='function'||typeof verifyCurrent!=='function'||!Number.isSafeInteger(byteCap)||byteCap<1||byteCap>CAP||!Number.isSafeInteger(sectionCap)||sectionCap<1||sectionCap>SECTION)throw Error('Invalid packed GPU owner');
 let live=new Map(),palette=null,revision=0,closed=false,bytes=0,peak=0,sectionPeak=0;
 const stats=()=>({revision,sections:live.size,gpuBytes:bytes,peakBytes:peak,sectionPeak,disposed:closed});
 const current=f=>{try{return !closed&&!gl.isContextLost()&&verifyCurrent(f)===true;}catch{return false;}};
 function dispose(){if(closed)return;closed=true;for(const row of live.values())gl.deleteBuffer(row.buffer);live.clear();palette=null;bytes=0;}
 function publish(packed,f){
  if(!current(f))return null;
  if(!f||!Number.isSafeInteger(f.revision)||f.revision<=revision||!Number.isSafeInteger(f.sourcePeakBytes)||f.sourcePeakBytes<0||!Number.isSafeInteger(f.sourceSectionPeak)||f.sourceSectionPeak<0||!Array.isArray(packed?.palette)||!Array.isArray(packed?.buffers)||packed.palette.length>65536||!packed.palette.every(s=>typeof s==='string')||new Set(packed.palette).size!==packed.palette.length)return null;
  const rows=new Map();let input=0,max=0;
  for(const r of packed.buffers){
   if(!r||typeof r.id!=='string'||!/^[-]?\d+,[-]?\d+,[-]?\d+$/.test(r.id)||rows.has(r.id)||!(r.data instanceof Uint16Array)||r.data.length%3||r.data.byteLength>SECTION)return null;
   const seen=new Set();
   for(let i=0;i<r.data.length;i+=3){const n=r.data[i];if(n>=4096||seen.has(n)||r.data[i+1]>=packed.palette.length||r.data[i+2]>=packed.palette.length)return null;seen.add(n);}
   rows.set(r.id,r.data);input+=r.data.byteLength;max=Math.max(max,r.data.byteLength);
  }
  if(input/6>MAX)return null;
  const paletteBytes=packed.palette.reduce((n,s)=>n+2*s.length,0),oldPaletteBytes=palette?.reduce((n,s)=>n+2*s.length,0)??0;
  if(f.sourcePeakBytes<input+paletteBytes||f.sourceSectionPeak<max)return null;
  const bound=gl.getParameter(gl.ARRAY_BUFFER_BINDING),changed=new Map(),allocated=new Map();let upload=0,readback=0;
  const samePalette=eq(palette,packed.palette);
  try{
   if(gl.getError()!==gl.NO_ERROR)return null;
   // Compare actual GPU bytes, not a hash or a retained CPU mirror.
   if(f.sourcePeakBytes+input+paletteBytes+oldPaletteBytes+bytes+max>byteCap)return null;
   for(const [id,data] of rows){
    const old=live.get(id);let identical=false;
    if(samePalette&&old&&old.bytes===data.byteLength){
     const scratch=new Uint16Array(data.length);gl.bindBuffer(gl.ARRAY_BUFFER,old.buffer);gl.getBufferSubData(gl.ARRAY_BUFFER,0,scratch);readback+=scratch.byteLength;
     identical=scratch.every((v,i)=>v===data[i]);
    }
    if(!identical){changed.set(id,data);upload+=data.byteLength;}
   }
   const total=f.sourcePeakBytes+input+paletteBytes+oldPaletteBytes+bytes+upload+max;
   const per=Math.max(0,...[...new Set([...live.keys(),...rows.keys()])].map(id=>f.sourceSectionPeak+(rows.get(id)?.byteLength??0)+(live.get(id)?.bytes??0)+(changed.get(id)?.byteLength??0)+max));
   if(total>byteCap||per>sectionCap||!current(f)||gl.getError()!==gl.NO_ERROR)return null;
   for(const [id,data] of changed){
    const buffer=gl.createBuffer();if(!buffer)throw Error('GPU allocation');
    allocated.set(id,{buffer,bytes:data.byteLength});gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const scratch=new Uint16Array(data.length);gl.getBufferSubData(gl.ARRAY_BUFFER,0,scratch);readback+=scratch.byteLength;if(!scratch.every((v,i)=>v===data[i])||gl.getError()!==gl.NO_ERROR)throw Error('GPU readback');
   }
   if(!current(f))throw Error('Revoked');
   const next=new Map([...rows.keys()].map(id=>[id,allocated.get(id)??live.get(id)]));
   const removed=[...live.keys()].filter(id=>!rows.has(id));
   for(const [id,old] of live)if(next.get(id)!==old)gl.deleteBuffer(old.buffer);
   live=next;allocated.clear();palette=[...packed.palette];revision=f.revision;bytes=input;peak=Math.max(peak,total);sectionPeak=Math.max(sectionPeak,per);
   return {revision,dirty:[...changed.keys(),...removed].sort(),uploadedBytes:upload,readbackBytes:readback,...stats()};
  }catch{return null;}finally{for(const r of allocated.values())gl.deleteBuffer(r.buffer);gl.bindBuffer(gl.ARRAY_BUFFER,bound);}
 }
 return Object.freeze({publish,stats,dispose});
}

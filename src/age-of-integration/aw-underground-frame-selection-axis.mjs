// Read-only selection from a qualified bounded frame and exact original section reader.
import {buildUndergroundSectionMesh} from './aw-underground-section-mesh.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createUndergroundFrameSelection({frame,reader,identity,readStamp,verifyCurrent,isSolid}={}){
 if(!frame||!reader||!identity||typeof readStamp!=='function'||typeof verifyCurrent!=='function'||typeof isSolid!=='function'||reader.authority?.readOnly!==true||reader.authority?.writeAuthorized!==false||reader.authority.sourceCommit!==identity.sourceCommit||reader.authority.identity.siteId!==identity.siteId||reader.authority.identity.revision!==identity.revision||reader.authority.identity.seed!==identity.seed)throw Error('selection boundary');
 const expected=Object.freeze({...identity});let closed=false,busy=false,active=null,released=null;
 function close(){if(!closed){closed=true;active=null;released=Promise.resolve().then(()=>frame.close());}return released??Promise.resolve();}
 function check(stamp){if(closed||reader.stats().revoked||frame.stats().closed||!same(readStamp(),stamp)||verifyCurrent(expected,stamp)!==true)throw Error('selection authority revoked');}
 async function render(requests){
 if(closed||busy)throw Error('selection unavailable');if(!Array.isArray(requests)||requests.length<1||requests.length>4)throw Error('selection boundary');
 const req=JSON.parse(JSON.stringify(requests));busy=true;active=null;
 try{const stamp=JSON.parse(JSON.stringify(readStamp()));if(!stamp||!same(stamp.identity,expected))throw Error('selection authority revoked');check(stamp);
 const output=await frame.render(req);check(stamp);if(output.frameRevision!==stamp.frameRevision||output.sections.length!==req.length)throw Error('selection frame mismatch');
 // Reconstruct exact face IDs on demand, no persistent mesh cache.
 active={stamp,req,output};return Object.freeze({frameRevision:output.frameRevision,sectionCount:req.length,writeAuthorized:false});
 }catch(e){await close();throw e;}finally{busy=false;}
 }
 async function pick(section,view,x,y){
 if(closed||busy||!active)throw Error('selection unavailable');
 if(![section,view,x,y].every(Number.isInteger)||section<0||section>=active.req.length||view<0||view>=active.req[section].views.length||x<0||x>7||y<0||y>7)throw Error('selection coordinates');
 busy=true;try{const {stamp,req,output}=active;check(stamp);const q=req[section].origin,v=req[section].views[view],bytes=output.sections[section].pixels[view],k=(x+8*y)*4,id=bytes[k]*256+bytes[k+1];
 if(!id){check(stamp);return null;}const mesh=buildUndergroundSectionMesh(reader,q,isSolid);check(stamp);const f=mesh.faces[id-1];if(!f)throw Error('selection face mismatch');
 const [fx,fy,fz,axis,sign,ordinal]=f,cell=[q[0]+fx,q[1]+fy,q[2]+fz];const depth=(bytes[k+2]*256+bytes[k+3])*v.range/65535;
 if(axis!==v.axis)throw Error('selection axis mismatch');
 const u=(axis+1)%3,b=(axis+2)%3,pu=v.origin[u]+(x+.5)*v.span/8,pv=v.origin[b]+(y+.5)*v.span/8;
 if(pu<cell[u]-q[u]||pu>=cell[u]-q[u]+1||pv<cell[b]-q[b]||pv>=cell[b]-q[b]+1)throw Error('selection transverse mismatch');
 const expectedDepth=(cell[axis]-q[axis]+(sign===1?1:0)-v.origin[axis])*v.direction;
 if(Math.abs(expectedDepth-depth)>v.range*2/65535)throw Error('selection depth mismatch');
 check(stamp);return Object.freeze({cell:Object.freeze(cell),axis,sign,ordinal,depth,frameRevision:stamp.frameRevision,writeAuthorized:false});
 }catch(e){await close();throw e;}finally{busy=false;}
 }
 return Object.freeze({render,pick,close,stats:()=>Object.freeze({closed,busy,active:!!active,writeAuthorized:false})});
}

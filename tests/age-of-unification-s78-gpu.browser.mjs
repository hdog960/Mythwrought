import {createAetherwildsProvider} from '../aw-source/src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../aw-source/src/aetherwilds/composed-world.mjs';
import {diagnoseFoldedPrimary57} from '../aw-source/src/aetherwilds/folded-primary-fiftyseven.mjs';
import {diagnoseFoldedBranch59} from '../aw-source/src/aetherwilds/folded-branches-fiftynine.mjs';
import {diagnoseFoldedDescendant60} from '../aw-source/src/aetherwilds/folded-descendants-sixty.mjs';
import {diagnoseFoldedExpansion61} from '../aw-source/src/aetherwilds/folded-expansion-sixtyone.mjs';
import {diagnoseVertical62} from '../aw-source/src/aetherwilds/folded-vertical-sixtytwo.mjs';
import {certifyStacked62,certifyReturn62,foldedRoutePreview62} from '../aw-source/src/aetherwilds/folded-route-certificates-sixtytwo.mjs';
import {dungeonGraph15} from '../aw-source/src/aetherwilds/dungeon-fifteen.mjs';
const w=createComposedWorld(createAetherwildsProvider({worldSeed:3912,isolatedCandidate:true}),{expandedMorphology:true}),p=diagnoseFoldedPrimary57(w,558,-148,1472,{experimental:true,rotation:1,side:1}).plan;
const bs=['crossing','reservoir'].map((kind,i)=>diagnoseFoldedBranch59(w,p,{experimental:true,kind,maxAttempts:i?1:22}).plan),a=diagnoseFoldedDescendant60(w,p,bs,{experimental:true,kind:'archive',maxAttempts:2}).plan,x=[],v=[];
for(const [kind,maxAttempts] of [['workshop',15],['observatory',18]])x.push(diagnoseFoldedExpansion61(w,p,bs,a,x,{experimental:true,kind,maxAttempts}).plan);
for(const [kind,maxAttempts] of [['council',24],['vault',6],['retreat',1]])v.push(diagnoseVertical62(w,p,bs,a,x,v,{experimental:true,kind,maxAttempts}).plan);
import {diagnoseShortcut63,shortcutOverlay63} from '../aw-source/src/aetherwilds/folded-shortcuts-sixtythree.mjs';
import {buildSeal63,sealedOverlay63,auditFoldedStage63} from '../aw-source/src/aetherwilds/folded-sealing-sixtythree.mjs';
import {supportedStairRoute54} from '../aw-source/src/aetherwilds/vertical-wing-fiftyfour.mjs';
const all=[...bs,a,...x,...v],primary=[0,1,2],open=all.map(q=>q.id),shortcuts=[];
for(const edge of dungeonGraph15(1).edges.filter(e=>e.gate==='return-verified')){const q=diagnoseShortcut63(w,p,bs,a,x,v,shortcuts,{experimental:true,from:edge.from,to:edge.to,maxVisited:60000}).plan;if(!q)throw Error('shortcut setup');shortcuts.push(q);}
const returns=shortcuts.map(q=>q.id);
import {entranceBoundary63} from '../aw-source/src/aetherwilds/folded-entrance-boundary-sixtythree.mjs';
import {foldedController63,foldedCompleteOverlay63} from '../aw-source/src/aetherwilds/folded-complete-controller-sixtythree.mjs';
import {decodeSection55} from '../aw-source/src/aetherwilds/packed-staging-fiftyfive.mjs';
const seal=buildSeal63(w,p,bs,a,x,v,shortcuts,{experimental:true});
import {foldedHostController64,initialFoldedHostProgress64} from '../aw-source/src/aetherwilds/folded-host-controller-sixtyfour.mjs';
import {createPackedSectionResidency} from '../src/age-of-integration/aw-packed-section-residency.mjs';
import {returnFaceDelta64} from '../aw-source/src/aetherwilds/folded-return-face-delta-sixtyfour.mjs';
const pack=view=>{
 const palette=[...new Set(view.changes.flatMap(v=>[v.old,v.material]))].sort(),lookup=new Map(palette.map((v,i)=>[v,i])),sections=new Map();
 for(const c of view.changes){const q=[c.x,c.y,c.z].map(v=>Math.floor(v/16)),id=q.join(','),local=(c.x-q[0]*16)+16*(c.y-q[1]*16)+256*(c.z-q[2]*16);if(!sections.has(id))sections.set(id,[]);sections.get(id).push(local,lookup.get(c.old),lookup.get(c.material));}
 return {palette,buffers:[...sections].map(([id,data])=>({id,data:new Uint16Array(data)}))};
};
export async function run(){
 let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1000));};
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2');eq(!!gl,true);
 const sentinel=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sentinel);gl.bufferData(gl.ARRAY_BUFFER,new Uint16Array([21,42]),gl.STATIC_DRAW);
 let auth=true,revision=12;
 const owner=createPackedSectionResidency(gl,{verifyCurrent:f=>auth===true&&f.revision===revision});
 const make=i=>pack(foldedCompleteOverlay63(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,primary,open,returns:returns.slice(0,i)}));
 const f=()=>({revision,sourcePeakBytes:970892,sourceSectionPeak:27648});
 let totalUpload=0,totalRead=0,dirty=0,initial=owner.publish(make(0),f());eq(!!initial,true);eq(initial.sections,114);eq(initial.gpuBytes,484926);eq(gl.getParameter(gl.ARRAY_BUFFER_BINDING)===sentinel,true);
 for(let i=0;i<4;i++){
  revision++;const next=make(i+1),d=returnFaceDelta64(w,p,bs,a,x,v,shortcuts,seal,{experimental:true,index:i});
  auth={};eq(owner.publish(next,f()),null);auth=true;
  const r=owner.publish(next,f());eq(!!r,true);eq(r.dirty,[...d.dirty].sort());eq(r.gpuBytes,484926);eq(r.peakBytes<=2097152,true);eq(r.sectionPeak<=884736,true);eq(gl.getParameter(gl.ARRAY_BUFFER_BINDING)===sentinel,true);eq(gl.getError(),gl.NO_ERROR);eq(owner.publish(next,f()),null);
  totalUpload+=r.uploadedBytes;totalRead+=r.readbackBytes;dirty+=r.dirty.length;
 }
 const st=owner.stats(),sent=new Uint16Array(2);gl.getBufferSubData(gl.ARRAY_BUFFER,0,sent);eq([...sent],[21,42]);owner.dispose();eq(owner.stats().gpuBytes,0);eq(owner.stats().disposed,true);eq(gl.getParameter(gl.ARRAY_BUFFER_BINDING)===sentinel,true);gl.deleteBuffer(sentinel);
 return {assertions:n,actualWebGL2:true,initialGPUBytes:initial.gpuBytes,dirtySections:dirty,incrementalUploadBytes:totalUpload,readbackBytes:totalRead,peakBytes:st.peakBytes,sectionPeak:st.sectionPeak,finalRevision:st.revision,disposedBytes:owner.stats().gpuBytes};
}

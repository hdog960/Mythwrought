// Transferred GH2 policy for the existing button mushroom only. No sidecar writes.
import {harvestFungalIdentity} from './fungal-identity.mjs';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&a.every((n,i)=>Number.isSafeInteger(n)&&n===b[i]);
// Host must supply actual mounted/natural/protection/interaction and canonical source state under one revision lease.
export function observeButtonMushroom(d,a,host){
 const p=harvestFungalIdentity(d);
 if(!p||p.sceneId!=='scene48:button-mushroom'||!a||a.kind!=='foraging'||!['world','profile','actor','attempt','source'].every(k=>id(a[k]))||a.source!==p.source||!same(a.cell,p.anchor)||!host||host.authorized!==true||!['world','profile','actor','attempt','source','kind'].every(k=>host[k]===a[k])||!same(host.cell,a.cell)||!id(host.generation)||host.generator!==d.generator||!id(host.generator)||host.seed!==p.seed||host.instanceKey!==p.instanceKey||!nat(host.revision)||host.revision===Number.MAX_SAFE_INTEGER||host.mounted!==true||host.resident!==true||host.natural!==true||host.placed!==false||host.protected!==false||host.allowed!==true||host.creative!==false||host.depleted!==false||host.available!==true||host.toolId!=='artifice:tool:foragers-sickle'||host.toolEligible!==true||host.obstructed!==false||!Number.isFinite(host.distance)||host.distance<0||host.distance>6)return null;
 return Object.freeze({...a,cell:Object.freeze([...a.cell]),generation:host.generation,revision:host.revision,instanceKey:p.instanceKey,resident:true,natural:true,placed:false,protected:false,allowed:true,creative:false,available:true,eligible:true,toolEligible:true,obstructed:false,distance:host.distance,sourceClass:'fungal',harvestable:true,durationMs:800});
}
// A pure candidate owner proposal, not a receipt. Caller must re-read actual authority at settlement.
export function proposeButtonMushroomHarvest(request,d,host){
 if(request?.version!=='harvest-activity-v1'||request.outcome!=='harvest-request')return null;
 const o=observeButtonMushroom(d,request,host);
 if(!o||request.expectedRevision!==o.revision)return null;
 return Object.freeze({reviewOnly:true,committed:false,world:o.world,profile:o.profile,generation:o.generation,actor:o.actor,attempt:o.attempt,source:o.source,instanceKey:o.instanceKey,expectedRevision:o.revision,nextRevision:o.revision+1,depleted:true,itemId:'artifice:material:button-mushroom',quantity:1});
}

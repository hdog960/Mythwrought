/** Restore-only exact authenticated fitted ordinary fixtures. No editing capability. */
const key=a=>a.join(','),same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]),intCell=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger);
const admitted=Object.freeze([Object.freeze({canonicalId:'r2:bookshop:mountain:medium:01',sourceVersion:'57241157f851bad17817666aea9a791c1a4d451b7268c1213d795e559e606abf',placementContractSha256:'ddd6913511620c7710bd76aa8d4b3c2d6f4566321096329c9664f82419edcca1',profileSha256:'9cc21cdca3fd49b95c079d6d74a72cf4c7fdd0a0513d7cdd562418fb79b30cc2',sitesSha256:'307735430028802d052252cce6020087991ee312dee8bedeec1a9e76fdfe8369',fixtureCount:9}),Object.freeze({canonicalId:'r2:tailor:mountain:small:01',sourceVersion:'07a85fdafb415e53526edeecb1750417bc6261e694e153b3b71ae71e224a66a6',placementContractSha256:'a49f1ff52b1aed3c220fe3e2f034a22bad413a6be1658cc434c610f04339bda6',profileSha256:'54e051592fe1e77926c8f9078347516cea1ca1d2f2e99f4c0458bbbbf768cd4c',sitesSha256:'69721c1428231743ddc1b45a9a3093c323556dc5fb2582c30b34d16b3d223032',fixtureCount:4})]);
const spec=owner=>owner?.profile&&admitted.find(p=>Object.keys(p).filter(k=>k!=='fixtureCount').every(k=>owner.profile[k]===p[k]));
const fixtureRows=owner=>[...owner.rows.values()].filter(r=>r.site.stock.asset.startsWith('pack5:'));
const matching=(world,owner,anchor,id,rotation,variant,sourceAuthenticated,recheck)=>{
 if(!spec(owner)||!sourceAuthenticated(owner.source)||!intCell(anchor)||!Number.isInteger(rotation)||rotation<0||rotation>3)return null;
 const row=owner.rows.get(key(anchor)),st=row?.site.stock,origin=owner.source.origin;
 if(!row||row.world!==world||row.profile!==owner.profile||!same(row.at,anchor)||!intCell(origin)||!same(st.at,anchor.map((v,i)=>v-origin[i]))||!same(row.site.at,st.at)||st.role!=='fixture'||row.site.seat||st.asset!==id||st.orientation!==rotation||st.variant!==variant||!['pack5:086','pack5:087'].includes(id)||!owner.protected.has(key(st.at))||!row.site.parts.length)return null;
 const prior=world.pack5Layer,live=prior?.cell(anchor);if(prior?.seed!==world.seed||!live||!same(live.anchor,anchor)||live.symbolicId!==id||live.rotation!==rotation||live.variant!==variant)return null;
 // Existing fitted owner verifies authenticated stock token plus every exact physical neighbor.
 const parts=recheck(row);if(!Array.isArray(parts)||parts.length!==row.site.parts.length)return null;return row;
};
export function exactFittedFixtureRestoreOwner(world,owner,anchor,id,rotation,variant,sourceAuthenticated,recheck){return Boolean(matching(world,owner,anchor,id,rotation,variant,sourceAuthenticated,recheck));}
export function requireExactFittedFixtureSnapshot(world,owner,snapshot,sourceAuthenticated,recheck){
 const p=spec(owner);if(!p)return false;const rows=fixtureRows(owner);if(rows.length!==p.fixtureCount||!Array.isArray(snapshot?.entries)||snapshot.seed!==world.seed)throw Error('Wrong authenticated fitted fixture snapshot scope');
 const found=new Map();for(const r of snapshot.entries){if(!Array.isArray(r)||r.length<5||!intCell(r.slice(0,3)))throw Error('Malformed saved Pack5 fixture');const k=key(r.slice(0,3));if(found.has(k))throw Error('Duplicate saved Pack5 fixture');found.set(k,r);}
 for(const row of rows){const r=found.get(key(row.at));if(!r||!exactFittedFixtureRestoreOwner(world,owner,row.at,r[3],r[4],r[5]??null,sourceAuthenticated,recheck))throw Error('Missing or changed exact authenticated fitted Pack5 fixture');}
 return true;
}
export function exactFittedFixtureRendererBytes(world,owner,record,sourceAuthenticated,recheck){
 if(!spec(owner))return 0;const row=owner.rows.get(key(record.anchor));if(!row)return 0;
 if(!matching(world,owner,record.anchor,record.symbolicId,record.rotation,record.variant,sourceAuthenticated,recheck))throw Error('Wrong exact authenticated fitted Pack5 render owner');
 return row.site.parts.length*36*36;
}

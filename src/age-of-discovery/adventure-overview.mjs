// Read-only verified discovery, completed quest and wallet projection; no new achievement, reward or currency authority.
import {validateCompleteRuns} from './run-validation.mjs';
export function buildAdventureOverview({scope,state,host}){
 const fail=reason=>({ok:false,reason});
 try{
 const token=v=>typeof v==="string"&&/^[A-Za-z0-9:._/-]{1,128}$/.test(v);
 const same=(a,b)=>a&&b&&["worldId","profileId","generation","actorId"].every(k=>token(a[k])&&a[k]===b[k]);
 if(!same(scope,state?.scope)||!validateCompleteRuns(scope,state.runs,(rows,s)=>host.verifyRuns(rows,s)===true)||!Array.isArray(state.claims)||state.claims.length>512||host.verifyState(state,scope)!==true)return fail("unverified-overview");
 const original=JSON.stringify(state);
 const known=new Map(),counts={caves:0,biomes:0,landmarks:0,islands:0,dungeonRooms:0,creatures:0,monuments:0},types={"legacy-natural-cave":"caves","v6-surface-biome":"biomes","legacy-voxel-landmark":"landmarks","veilreach-island":"islands","dungeon-room":"dungeonRooms","original-creature":"creatures","dungeon-monument":"monuments"};
 for(const c of state.claims){
 if(!token(c.sourceType)||!token(c.semanticId)||known.has(JSON.stringify([c.sourceType,c.semanticId])))return fail("invalid-claim");
 known.set(JSON.stringify([c.sourceType,c.semanticId]),c);
 if(Object.hasOwn(types,c.sourceType)){
 if(host.verifyDiscovery(c,scope)!==true)return fail("unverified-discovery");
 counts[types[c.sourceType]]++;
 }
 }
 const achievements=[];
 for(const {definition:d,run:r} of state.runs){
 if(r.status!=="completed")continue;
 if(host.verifyCompletion(d,r,scope)!==true)return fail("unverified-completion");
 achievements.push({title:d.name??d.id,attempt:r.attempt,questId:d.id});
 }
 let wallet=null;const w=host.readWallet(scope);
 if(w!==null){
 if(!w||!same(scope,w.scope)||!token(w.currencyRef)||!token(w.revision)||!Number.isSafeInteger(w.units)||w.units<0||typeof w.label!=="string"||!w.label.trim()||w.label.length>64||host.verifyWallet(w,scope)!==true)return fail("unverified-wallet");
 wallet={units:w.units,label:w.label,revision:w.revision};
 }
 if(JSON.stringify(state)!==original)return fail("changed-overview");
 return {ok:true,counts,achievements,wallet};
 }catch{return fail("unavailable");}
}

export function mountAdventureOverview(root,readOverview){
 if(!root?.ownerDocument||typeof readOverview!=="function")throw Error("Missing overview host");
 const d=root.ownerDocument,panel=d.createElement("section");panel.className="adventure-journal";panel.setAttribute("aria-label","Adventure overview");
 const heading=d.createElement("h2");heading.textContent="Discoveries & achievements";
 const refreshButton=d.createElement("button");refreshButton.type="button";refreshButton.textContent="Refresh";
 const body=d.createElement("div");body.className="adventure-journal-rows";body.setAttribute("aria-live","polite");
 let disposed=false;
 const refresh=()=>{
 if(disposed)return;
 body.replaceChildren();
 let v;try{v=readOverview();}catch{v=null;}
 if(!v?.ok){body.textContent="Overview unavailable.";return;}
 const section=(title,lines)=>{const item=d.createElement("article"),h=d.createElement("h3");h.textContent=title;item.append(h);for(const line of lines){const p=d.createElement("p");p.textContent=line;item.append(p);}body.append(item);};
 section("Discoveries",["Caves: "+v.counts.caves,"Biomes: "+v.counts.biomes,"Landmarks: "+v.counts.landmarks,...[["Islands","islands"],["Dungeon rooms","dungeonRooms"],["Creature species","creatures"],["Monuments","monuments"]].filter(([,key])=>Number.isSafeInteger(v.counts[key])&&v.counts[key]>=0).map(([label,key])=>label+": "+v.counts[key])]);
 section("Completed quests",v.achievements.length?v.achievements.map(a=>a.title+" — attempt "+a.attempt):["No completed quests yet."]);
 section("Balance",v.wallet?[String(v.wallet.units)+" "+v.wallet.label]:["Balance unavailable."]);
 };
 refreshButton.addEventListener("click",refresh);panel.append(heading,refreshButton,body);root.append(panel);refresh();
 return {refresh,dispose:()=>{disposed=true;panel.remove();}};
}

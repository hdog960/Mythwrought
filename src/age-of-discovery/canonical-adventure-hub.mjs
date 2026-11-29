// AD4 composed owner-backed hub. Serialize local operations, refresh canonical projection before and after actions; actual atomic owner remains authoritative.
import {mountAdventureHub} from './adventure-hub.mjs';
export function mountCanonicalAdventureHub(root,{journal,commerce,overview,readQuestOffers,questController,readCommonPending,onClose,ownsQuestController=false}){
 if(!questController||typeof readCommonPending!=="function"||typeof readQuestOffers!=="function"||typeof ownsQuestController!=="boolean")throw Error("Missing owner guard");
 let disposed=false,working=false,ready=false;
 const inspect=()=>{
 try{
 if(disposed||!ready)return {ok:false};
 const a=questController.readPending(),b=readCommonPending();
 if(a?.ok!==true||b?.ok!==true||!Object.hasOwn(a,"attempt")||!Object.hasOwn(b,"attempt"))return {ok:false};
 if(a.attempt!==null&&b.attempt!==null&&JSON.stringify(a.attempt)!==JSON.stringify(b.attempt))return {ok:false};
 return {ok:true,attempt:JSON.parse(JSON.stringify(a.attempt??b.attempt))};
 }catch{return {ok:false};}
 };
 const read=()=>working?{ok:false}:inspect();
 const sync=async()=>{ready=false;const result=await questController.refresh();ready=!disposed&&result?.ok===true;return ready;};
 const exclusive=async(fn)=>{
 if(disposed||working)return {ok:false,verified:false};
 working=true;
 try{return await fn();}catch{ready=false;return {ok:false,verified:false};}
 finally{working=false;if(!disposed)hub.refresh();}
 };
 const perform=(kind,fn,arg,recover=false)=>exclusive(async()=>{
 if(!await sync())return {verified:false};
 const p=inspect();
 if(!p.ok||(!recover&&p.attempt!==null)||(recover&&(p.attempt===null||(kind==="quest")!==(p.attempt.actionKind==="quest"))))return {verified:false};
 const result=await fn(arg);
 if(disposed)return {verified:false};
 if(!await sync())return {verified:false};
 const terminal=inspect();
 if(!terminal.ok||terminal.attempt!==null)return {verified:false};
 return result;
 });
 const closeOwned=()=>{if(disposed)return;disposed=true;ready=false;if(ownsQuestController)questController.dispose();};
 const hub=mountAdventureHub(root,{journal,overview,onClose:()=>{closeOwned();onClose();},questActions:{readOffers:readQuestOffers,readPending:read,submit:a=>perform("quest",questController.submit,a),recover:a=>perform("quest",questController.recover,a,true)},commerce:{...commerce,readPending:read,submitTrade:a=>perform("trade",commerce.submitTrade,a),recoverTrade:a=>perform("trade",commerce.recoverTrade,a,true)},onRefresh:()=>refresh()});
 function refresh(){return exclusive(async()=>({ok:await sync()}));}
 return {select:hub.select,refresh,dispose:()=>{closeOwned();hub.dispose();}};
}

// AD4 composition with actual quest controller and common owner pending projection. Owner still enforces atomic cross-writer authorization at commit.
import {mountAdventureHub} from './adventure-hub.mjs';
export function mountCanonicalAdventureHub(root,{journal,commerce,overview,readQuestOffers,questController,readCommonPending,onClose}){
 if(!questController||typeof readCommonPending!=="function"||typeof readQuestOffers!=="function")throw Error("Missing owner guard");
 let disposed=false,refreshing=true;
 const read=()=>{
 try{
 if(disposed||refreshing)return {ok:false};
 const a=questController.readPending(),b=readCommonPending();
 if(a?.ok!==true||b?.ok!==true||!Object.hasOwn(a,"attempt")||!Object.hasOwn(b,"attempt"))return {ok:false};
 // Any uncertain/mismatched owner projection blocks both new actions.
 if(a.attempt!==null&&b.attempt!==null&&JSON.stringify(a.attempt)!==JSON.stringify(b.attempt))return {ok:false};
 return {ok:true,attempt:JSON.parse(JSON.stringify(a.attempt??b.attempt))};
 }catch{return {ok:false};}
 };
 const guarded=async(fn,argument)=>{
 const p=read();if(!p.ok||p.attempt!==null)return {verified:false};
 return fn(argument);
 };
 const hub=mountAdventureHub(root,{journal,overview,onClose:()=>{disposed=true;onClose();},questActions:{readOffers:readQuestOffers,readPending:read,submit:a=>guarded(questController.submit,a),recover:async()=>{const p=read();if(!p.ok||p.attempt?.actionKind!=="quest")return {verified:false};return questController.recover();}},commerce:{...commerce,readPending:read,submitTrade:a=>guarded(commerce.submitTrade,a),recoverTrade:a=>{const p=read();return p.ok&&p.attempt!==null&&p.attempt.actionKind!=="quest"?commerce.recoverTrade(a):Promise.resolve({verified:false});}}});
 async function refresh(){if(disposed)return {ok:false};refreshing=true;hub.refresh();try{return await questController.refresh();}finally{refreshing=false;if(!disposed)hub.refresh();}}
 return {select:hub.select,refresh,dispose:()=>{disposed=true;hub.dispose();}};
}

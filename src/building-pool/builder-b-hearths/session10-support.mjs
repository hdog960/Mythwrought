// HB6 S10 bounded support cohort; immutable historical originals and S09 successor retained.
import {getHearthsSession03Houses} from './session03-houses.mjs';
import {getHearthsSession04Houses} from './session04-houses.mjs';
import {buildHearthsSupportSuccessor} from './session09-support.mjs';
import {resolvePack2BuilderAsset} from '../../builder-assets/pack2.mjs';
export function getHearthsSession10SupportCohort(){return [...getHearthsSession03Houses(),...getHearthsSession04Houses()].map(buildHearthsSupportSuccessor);}
export function getHearthsSession10SupportSuccessors(){return getHearthsSession10SupportCohort().filter(s=>s.piers.length>0);}
const faceArea=(a,b)=>Math.max(0,Math.min(a[3],b[3])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[5],b[5])-Math.max(a[2],b[2]));
// Geometric bearing only; neither strength nor live material resolution is certified.
export function auditHearthsFrontPostContacts(s){
 const v=new Map(s.staticPlacements.map(p=>[p.at.join(','),p]));
 return s.staticPlacements.filter(p=>p.roofPost==='front-support'&&p.at[1]===1).map(p=>{
 const [x,,z]=p.at,col=[0,1,2,3,4].map(y=>v.get([x,y,z].join(',')));
 const boxes=resolvePack2BuilderAsset(p.asset,p.orientation).shape.boxes;
 const bottom=boxes.filter(b=>b[1]===0),top=boxes.filter(b=>b[4]===1);
 const contact=col[0]?.role==='foundation'&&['live:wood','live:stone'].includes(col[0].asset)&&col[0].occupancy.kind==='full-cell'&&col[4]?.role==='support'&&col[4].asset==='live:wood'&&col[4].occupancy.kind==='full-cell'&&col.slice(1,4).every(q=>q?.asset===p.asset&&q.orientation===p.orientation)&&bottom.some(b=>top.some(t=>faceArea(b,t)>0));
 return {at:p.at,contact,asset:p.asset,boxes};
 });
}

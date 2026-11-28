// PM2/6: a read-only minimum route from empty ranks using the existing compiler.
import {candidatePoints} from './specialization.mjs';
export function minimumRankPlan(tree,key,rank,interval=3){
 try{
  if(!Number.isInteger(rank)||rank<1||!Array.isArray(tree?.nodes)||tree.nodes.length>128)return null;
  candidatePoints(1,interval);
  const nodes=new Map(tree.nodes.map(n=>[n.id,n])),required=new Map(),visiting=new Set(),order=[];
  function visit(id,target){
   const n=nodes.get(id);if(!n||target>n.costs.length||visiting.has(id))throw Error('Invalid route');
   if((required.get(id)??0)>=target)return;
   visiting.add(id);for(const q of n.requires)visit(q.id,q.rank);visiting.delete(id);
   if(!required.has(id))order.push(id);required.set(id,target);
  }
  visit(key,rank);
  const ranks=Object.fromEntries(required),totalCost=order.reduce((sum,id)=>sum+nodes.get(id).costs.slice(0,ranks[id]).reduce((a,b)=>a+b,0),0);
  const levelGate=Math.max(1,...order.map(id=>nodes.get(id).level));
  let level=levelGate;while(level<=99&&candidatePoints(level,interval)<totalCost)level++;
  if(level>99)return null;
  const budget=candidatePoints(level,interval);let allocation=tree.inspect({},level,budget),purchases=[];
  for(const id of order)for(let i=1;i<=required.get(id);i++){allocation=tree.purchase(allocation.ranks,id,level,budget);purchases.push(Object.freeze({node:id,rank:i}));}
  if(allocation.spent!==totalCost)return null;
  return Object.freeze({level,levelGate,totalCost,remaining:allocation.remaining,ranks:allocation.ranks,purchases:Object.freeze(purchases)});
 }catch{return null;}
}

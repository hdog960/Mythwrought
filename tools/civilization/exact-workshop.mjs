import {exactWorkshop} from '../../src/civilization/exact-workshop-lineage.mjs';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(JSON.stringify(b)).digest('hex');
export function deriveWorkshop(id,b){
 const w=exactWorkshop(id);
 if(!w||b.id!==(w.producerId??id)||hash(b)!==w.old)throw Error('Wrong workshop source');
 const n=structuredClone(b);
 for(const [name,i,asset] of w.replace)n.modules.find(m=>m.id===name).cells[i][3]=asset;
 if(Array.isArray(w.material)){const pins={'r3a:stonemason:enchanted-forest:large:1':[81,76],'r3a:stonemason:desert:large:1':[90,110],'r3a:stonemason:desert:medium:1':[240,55]}[w.id];if(!pins||w.material.length!==w.add.length||w.material.filter(a=>a==='pack1:002').length!==pins[0]||w.material.filter(a=>a==='pack2:013').length!==pins[1]||w.material.length!==pins[0]+pins[1])throw Error('Wrong exact mixed-workshop material scope');}
 n.modules.find(m=>m.id==='wall-01').cells.push(...w.add.map((at,j)=>[...at,Array.isArray(w.material)?w.material[j]:w.material]));
 if(w.additionalRails){if(w.id!=='r3a:stonemason:temperate:large:1'||w.additionalRails.length!==3||hash(n)!==w.priorRepair)throw Error('Wrong exact temperate mason intermediate');const occupied=new Set(n.modules.flatMap(m=>m.cells.map(c=>c.slice(0,3).join(','))));const truss=n.modules.find(m=>m.id==='roof-truss-01');for(const at of w.additionalRails){if(occupied.has(at.join(',')))throw Error('Temperate rail overwrites authored cell');occupied.add(at.join(','));truss.cells.push([...at,'pack2:018']);}}
 if(hash(n)!==w.next)throw Error('Unexpected workshop geometry');
 return n;
}

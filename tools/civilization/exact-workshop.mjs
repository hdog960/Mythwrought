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
 if(w.overheadEdits){if(hash(n)!==w.priorOverheadRepair||!['r3a:stonemason:enchanted-forest:small:1','r3a:stonemason:enchanted-forest:medium:1','r3a:stonemason:mountain:medium:1','r3a:stonemason:snow:medium:1'].includes(w.id))throw Error('Wrong exact overhead masonry predecessor');const occupied=new Set(n.modules.flatMap(m=>m.cells.map(c=>c.slice(0,3).join(','))));for(const e of w.overheadEdits){const m=n.modules.find(m=>m.id===e.module),a=e.after;if(!m||a[1]<8)throw Error('Invalid overhead repair');if(e.before===null){if(m.cells.length!==e.row||occupied.has(a.slice(0,3).join(','))||a[3]!=='pack2:018')throw Error('Invalid exact overhead tie');m.cells.push(a);occupied.add(a.slice(0,3).join(','));}else{if(JSON.stringify(m.cells[e.row])!==JSON.stringify(e.before)||e.before[3]!=='pack1:010'||a[3]!=='pack1:002'||a.slice(0,3).join(',')!==e.before.slice(0,3).join(','))throw Error('Invalid exact overhead capital');m.cells[e.row]=a;}}}
 if(hash(n)!==w.next)throw Error('Unexpected workshop geometry');
 return n;
}

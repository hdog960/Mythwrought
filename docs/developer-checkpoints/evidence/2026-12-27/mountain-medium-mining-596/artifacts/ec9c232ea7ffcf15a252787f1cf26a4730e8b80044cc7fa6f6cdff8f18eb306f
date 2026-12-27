import {laterLayoutForgeCandidates} from './original-blacksmith-later-layout-candidates.mjs';
// The explicitly approved inactive anvil family. It retains the cold hearth and every authored cell.
import {saveFingerprint} from '../persistence.mjs';
import {secondLayoutForgeCandidates} from './original-blacksmith-second-layout-candidates.mjs';
import {PAIRED_STONE_SLAB} from '../block-packs/pack-1/stone-shapes.mjs';
import {OPEN_FLUE_MASONRY} from '../block-packs/pack-4/hearth-civic.mjs';
const key=a=>a.join(','),same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&key(a)===key(b);
export function inactiveSecondForgeSource(bp,version){const row=[...secondLayoutForgeCandidates,...laterLayoutForgeCandidates].find(r=>r.producerId===bp?.id&&r.sourceVersion===version);if(!row)return null;if(bp.type!=='blacksmith'||bp.biome!==row.biome||saveFingerprint(JSON.stringify(bp))!==row.fingerprint)throw Error('Inactive smith source fingerprint changed');const anvil=bp.features.filter(f=>f.assetRef==='pack5:088'),hearth=bp.features.filter(f=>f.assetRef==='pack4:064');if(anvil.length!==1||hearth.length!==1||anvil[0].name!==(row.anvilName??'non-operating anvil')||anvil[0].active!==false||!same(anvil[0].position,row.anvil)||hearth[0].name!==(row.hearthName??'cold forge-mouth with hollow masonry flue')||hearth[0].active!==false||!same(hearth[0].position,row.hearth))throw Error('Inactive smith fixtures changed');return row;}
export function inactiveSecondForgeAnvilAt(bp,version,cell,authored){const row=inactiveSecondForgeSource(bp,version);return !!row&&same(cell,row.anvil)&&authored?.orientation==='north'&&authored.variant==='blackiron-horn'&&!Object.keys(authored.state??{}).length;}
export function bindInactiveSecondForge(bp,version,placements){const row=inactiveSecondForgeSource(bp,version);if(!row)return null;const [ax,ay,az]=row.anvil,[hx,hy,hz]=row.hearth,at=new Map(placements.map(p=>[key(p.at),p]));if(at.size!==placements.length)throw Error('Inactive forge occupied source duplicates');const anvil=at.get(key(row.anvil)),hearth=at.get(key(row.hearth)),bearing=at.get(key([ax,ay-1,az])),foundation=at.get(key([ax,ay-2,az])),back=at.get(key([hx,hy,hz+1]));if(anvil?.asset!=='pack5:088'||anvil.variant!=='blackiron-horn'||anvil.orientation!=='north'||hearth?.asset!=='pack4:064'||hearth.orientation!=='north'||hearth.variant||bearing?.asset!=='pack1:007'||bearing.variant||foundation?.asset!=='pack1:002'||back?.asset!=='pack1:002')throw Error('Inactive forge exact supporting and fixture geometry refused');// Latest canonical stock permits explicit same-source limestone support. Original foundation stays unchanged.
return placements.map(p=>p===bearing?{...p,variant:PAIRED_STONE_SLAB,supportAt:[ax,ay-2,az]}:p===hearth?{...p,variant:OPEN_FLUE_MASONRY}:p);}




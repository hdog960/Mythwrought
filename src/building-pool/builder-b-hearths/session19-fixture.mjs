// HB6 S19 same-ID Honeybrook fixture correction; original S18 immutable.
import {getHearthsSession18Houses} from './session18-houses.mjs';
import {validateBlueprint} from '../roadmap-1a/legacy-schema.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
const key=p=>p.join(',');
export function getHearthsSession19HoneybrookFixtureSuccessor(){
 const original=getHearthsSession18Houses().find(b=>b.id==='r1:house:temperate:small:010');
 const from=[39,1,7],to=[39,1,8],map=new Map(original.placements.map(p=>[key(p.at),p])),fixture=map.get(key(from));
 if(fixture?.asset!=='pack4:064'||fixture.orientation!=='north'||map.has(key(to))||map.has('39,2,8'))throw Error('Fixture successor input changed');
 const changed={...fixture,at:to},mount=pack4BuilderPlacement(changed),back=map.get(key(mount.supportAt));
 if(!back||back.role!=='partition'||back.asset!=='live:wood'||back.occupancy.kind!=='full-cell')throw Error('No actual occupied backing');
 if(!original.walkable.some(p=>key(p)===key(to))||original.walkable.some(p=>key(p)===key(from)))throw Error('Walk identity changed');
 const effective={...original,placements:original.placements.map(p=>p===fixture?changed:p),walkable:original.walkable.map(p=>key(p)===key(to)?from:p)};validateBlueprint(effective);
 return {id:original.id,original,effective,from,to,supportAt:mount.supportAt,quotaDelta:0};
}

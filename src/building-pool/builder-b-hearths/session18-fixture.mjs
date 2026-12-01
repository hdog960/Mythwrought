// HB6 S18 same-ID fixture successor; original S17 immutable.
import {getHearthsSession17Houses} from './session17-houses.mjs';
import {validateBlueprint} from '../roadmap-1a/legacy-schema.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
const key=p=>p.join(',');
export function getHearthsSession18AppletwistFixtureSuccessor(){
 const original=getHearthsSession17Houses().find(b=>b.id==='r1:house:temperate:small:018');
 const from=[40,1,10],to=[40,1,11],map=new Map(original.placements.map(p=>[key(p.at),p])),fixture=map.get(key(from));
 if(fixture?.asset!=='pack4:064'||fixture.orientation!=='north'||map.has(key(to))||map.has('40,2,11'))throw Error('Fixture successor input changed');
 const changed={...fixture,at:to},mount=pack4BuilderPlacement(changed),back=map.get(key(mount.supportAt));
 if(!back||back.role!=='partition'||back.asset!=='live:wood'||back.occupancy.kind!=='full-cell')throw Error('No actual occupied backing');
 const walkable=original.walkable.map(p=>key(p)===key(to)?from:p);
 if(!original.walkable.some(p=>key(p)===key(to))||original.walkable.some(p=>key(p)===key(from)))throw Error('Walk identity changed');
 const effective={...original,placements:original.placements.map(p=>p===fixture?changed:p),walkable};validateBlueprint(effective);
 return {id:original.id,original,effective,from,to,supportAt:mount.supportAt,quotaDelta:0};
}

import {test} from 'node:test';
import {terrainHeight,baseBlock} from '../src/voxel.mjs';
import {voxelLandmarksForChunk} from '../src/voxel-landmarks.mjs';
import {effectiveFirstShrines} from '../src/age-of-ancients/shrine-support-successors.mjs';
import {secondShrines,geometrySignature} from '../src/age-of-ancients/shrine-blueprints-02.mjs';
function compareLegacy(plans,signature,generate,terrainHeight,baseBlock){let witnesses=[],checks=0;const sigs=plans.map(d=>signature(d.cells));for(let dx=-5;dx<=5;dx++)for(let dz=-5;dz<=5;dz++){let cx=dx*10+2,cz=dz*10+4;const a=generate(cx,cz,179,{heightAt:terrainHeight,baseAt:baseBlock});for(const s of a.sites){if(s.kind!=="shrine")continue;if(a.sites.length!==1)continue;const cells=[...a.blocks].map(([k,v])=>[...k.split(",").map(Number),v]);const sign=signature(cells);for(const p of sigs){if(p===sign)throw Error("duplicate legacy shrine");checks++}witnesses.push({cx,cz,count:cells.length})}}if(!witnesses.length)throw Error("no actual legacy witnesses");return {witnesses,checks}}
test('AS2 compare against actual legacy shrine generator seed179',()=>compareLegacy([...effectiveFirstShrines,...secondShrines],geometrySignature,voxelLandmarksForChunk,terrainHeight,baseBlock));

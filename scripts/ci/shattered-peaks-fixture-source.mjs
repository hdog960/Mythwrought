export const mountRegionalPeaks = 'const mountPeaksTerrain=terrain=>new Pack2LiveWorld(terrain);\n';

// Use the released class identity and preserve the released backing terrain.
export const mountReleasedPeaks = `
import { FourRegionWorld as ReleasedPeaksWorld, fourRegionProfile as releasedPeaksProfile } from './manual-biomes/profile-world.mjs';
import { VEILREACH_GENERATOR as releasedPeaksGenerator } from './environment-ground.mjs';
function mountPeaksTerrain(terrain){
  const released=new ReleasedPeaksWorld(terrain.seed,releasedPeaksProfile(terrain.seed,releasedPeaksGenerator));
  const get=(x,y,z)=>{
    const id=released.get(x,y,z);
    return id!==0||y<20||released.environmentCaves.get(x,y,z)!==undefined?id:terrain.get(x,y,z);
  };
  const fixture=Object.create(released,{
    get:{value:get},naturalAndLandmarkBlock:{value:get},
    upperSourceProfile:{value:released.upperSourceProfile},
    upperNaturalRevision:{value:released.upperNaturalRevision},
    upperNaturalOccupied:{value:key=>released.upperNaturalOccupied(key)||terrain.upperNaturalOccupied(key)},
    upperSupportedCells:{value:(...cell)=>released.upperSupportedCells(...cell)},
    set:{value(){throw Error('Peaks fixture is read-only');}},save:{value(){throw Error('Peaks fixture is read-only');}}
  });
  return new Pack2LiveWorld(fixture);
}
`;

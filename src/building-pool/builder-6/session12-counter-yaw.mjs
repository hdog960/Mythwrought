import {getBuilder6Session11BakeryBearingCandidates} from './session11-bakery-bearing.mjs';
export const S12_COUNTER_YAW_PLANS={
  "r2:bakery:temperate:large:05": [
    {
      "at": [
        44,
        2,
        17
      ],
      "yaw": 2,
      "faces": [
        {
          "role": "customer",
          "at": [
            44,
            2,
            16
          ],
          "distance": 13,
          "counterProbeHits": 0
        },
        {
          "role": "vendor",
          "at": [
            44,
            2,
            18
          ],
          "distance": 15,
          "counterProbeHits": 0
        }
      ]
    }
  ],
  "r2:bakery:snow:large:03": []
};
export function getBuilder6Session12CounterYawCandidates(){return getBuilder6Session11BakeryBearingCandidates().map(bp=>{const plans=new Map(S12_COUNTER_YAW_PLANS[bp.id].map(p=>[p.at.join(','),p.yaw]));let n=0;const voxels=bp.voxels.map(v=>{const yaw=plans.get([v.x,v.y,v.z].join(','));if(yaw===undefined)return v;if(v.material!=='pack5:086'||v.kind!=='fixture')throw Error('counter identity changed');n++;return {...v,orientation:yaw}});if(n!==plans.size)throw Error('missing selected counter');return {...bp,voxels}})}

import {getBuilder6BearingSuccessors} from './session05-bearing.mjs';
export const FINAL_PLANS={
  "r2:pet-shop:enchanted-forest:large:02": [
    {
      "x": 81,
      "z": 87
    },
    {
      "x": 87,
      "z": 55
    }
  ],
  "r2:magic-shop:mountain:large:01": [
    {
      "x": 24,
      "z": 72
    },
    {
      "x": 29,
      "z": 63
    },
    {
      "x": 50,
      "z": 25
    },
    {
      "x": 56,
      "z": 27
    },
    {
      "x": 57,
      "z": 11
    },
    {
      "x": 64,
      "z": 27
    },
    {
      "x": 68,
      "z": 12
    },
    {
      "x": 69,
      "z": 28
    },
    {
      "x": 72,
      "z": 50
    },
    {
      "x": 73,
      "z": 14
    },
    {
      "x": 82,
      "z": 49
    },
    {
      "x": 92,
      "z": 60
    },
    {
      "x": 95,
      "z": 57
    },
    {
      "x": 84,
      "z": 59
    }
  ]
};
export function getBuilder6FinalBearingSuccessors(){return getBuilder6BearingSuccessors().map(bp=>{const plan=FINAL_PLANS[bp.id],key=(x,y,z)=>[x,y,z].join(','),map=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),added=[];for(const {x,z} of plan){if(map.get(key(x,0,z))?.material!=='pack1:002'||map.get(key(x,1,z))?.material!=='pack2:013'||map.get(key(x,6,z))?.material!=='pack2:013')throw Error('bearing chain');for(let y=2;y<=5;y++){const k=key(x,y,z);if(map.has(k))throw Error('occupied bearing cell');const v={x,y,z,kind:'wall',material:'pack2:013',role:'B6 S05 final roof bearing pier'};map.set(k,v);added.push(v);}}return {...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...plan.map(({x,z})=>({x,z,roofElevation:6}))]};});}

import {getBuilder6AlternateSuccessors} from './session05-alternate.mjs';
export const PLANS={
  "r2:pet-shop:enchanted-forest:large:02": [
    {
      "x": 64,
      "z": 59
    },
    {
      "x": 20,
      "z": 57
    },
    {
      "x": 70,
      "z": 54
    },
    {
      "x": 25,
      "z": 18
    },
    {
      "x": 72,
      "z": 47
    },
    {
      "x": 30,
      "z": 49
    },
    {
      "x": 60,
      "z": 55
    },
    {
      "x": 61,
      "z": 64
    },
    {
      "x": 74,
      "z": 58
    },
    {
      "x": 16,
      "z": 53
    },
    {
      "x": 20,
      "z": 15
    },
    {
      "x": 22,
      "z": 23
    },
    {
      "x": 25,
      "z": 59
    },
    {
      "x": 27,
      "z": 53
    },
    {
      "x": 34,
      "z": 54
    },
    {
      "x": 66,
      "z": 66
    },
    {
      "x": 67,
      "z": 44
    },
    {
      "x": 75,
      "z": 51
    },
    {
      "x": 13,
      "z": 19
    },
    {
      "x": 15,
      "z": 23
    },
    {
      "x": 20,
      "z": 47
    },
    {
      "x": 25,
      "z": 46
    },
    {
      "x": 27,
      "z": 22
    },
    {
      "x": 59,
      "z": 48
    },
    {
      "x": 59,
      "z": 60
    },
    {
      "x": 59,
      "z": 88
    },
    {
      "x": 62,
      "z": 45
    },
    {
      "x": 70,
      "z": 68
    },
    {
      "x": 70,
      "z": 87
    },
    {
      "x": 76,
      "z": 62
    },
    {
      "x": 91,
      "z": 52
    },
    {
      "x": 73,
      "z": 66
    }
  ],
  "r2:magic-shop:mountain:large:01": [
    {
      "x": 70,
      "z": 55
    },
    {
      "x": 19,
      "z": 18
    },
    {
      "x": 20,
      "z": 27
    },
    {
      "x": 54,
      "z": 23
    },
    {
      "x": 19,
      "z": 37
    },
    {
      "x": 20,
      "z": 45
    },
    {
      "x": 64,
      "z": 14
    },
    {
      "x": 70,
      "z": 17
    },
    {
      "x": 93,
      "z": 53
    },
    {
      "x": 21,
      "z": 69
    },
    {
      "x": 25,
      "z": 65
    },
    {
      "x": 33,
      "z": 66
    },
    {
      "x": 51,
      "z": 18
    },
    {
      "x": 60,
      "z": 25
    },
    {
      "x": 74,
      "z": 59
    },
    {
      "x": 81,
      "z": 57
    },
    {
      "x": 85,
      "z": 53
    },
    {
      "x": 17,
      "z": 23
    },
    {
      "x": 22,
      "z": 32
    },
    {
      "x": 35,
      "z": 71
    },
    {
      "x": 53,
      "z": 13
    },
    {
      "x": 62,
      "z": 20
    },
    {
      "x": 66,
      "z": 58
    },
    {
      "x": 67,
      "z": 51
    },
    {
      "x": 72,
      "z": 22
    },
    {
      "x": 89,
      "z": 50
    },
    {
      "x": 15,
      "z": 39
    },
    {
      "x": 16,
      "z": 29
    },
    {
      "x": 18,
      "z": 51
    },
    {
      "x": 20,
      "z": 13
    },
    {
      "x": 22,
      "z": 21
    },
    {
      "x": 23,
      "z": 16
    }
  ]
};
export function getBuilder6BearingSuccessors(){return getBuilder6AlternateSuccessors().map(bp=>{const plan=PLANS[bp.id],key=(x,y,z)=>[x,y,z].join(','),map=new Map(bp.voxels.map(v=>[key(v.x,v.y,v.z),v])),added=[];for(const {x,z} of plan){if(map.get(key(x,0,z))?.material!=='pack1:002'||map.get(key(x,1,z))?.material!=='pack2:013'||map.get(key(x,6,z))?.material!=='pack2:013')throw Error('bearing chain');for(let y=2;y<=5;y++){const k=key(x,y,z);if(map.has(k))throw Error('occupied bearing cell');const v={x,y,z,kind:'wall',material:'pack2:013',role:'B6 S05 bounded roof bearing pier'};map.set(k,v);added.push(v);}}return {...bp,voxels:[...bp.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...bp.sourceSupportAudits,...plan.map(({x,z})=>({x,z,roofElevation:6}))]};});}

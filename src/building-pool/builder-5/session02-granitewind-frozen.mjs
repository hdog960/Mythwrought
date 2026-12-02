import {getBuilderCSession47EarlyOrientationSuccessors} from '../builder-c-bastions/session47-early-orientation-successor.mjs';
// Frozen exact S01 admitted repair coordinates, no repeated support search.
export const PIERS=[
  {
    "x": 18,
    "z": 50
  },
  {
    "x": 64,
    "z": 51
  },
  {
    "x": 72,
    "z": 46
  },
  {
    "x": 74,
    "z": 56
  },
  {
    "x": 61,
    "z": 43
  },
  {
    "x": 12,
    "z": 46
  },
  {
    "x": 23,
    "z": 45
  },
  {
    "x": 61,
    "z": 58
  },
  {
    "x": 13,
    "z": 54
  },
  {
    "x": 16,
    "z": 13
  },
  {
    "x": 21,
    "z": 56
  },
  {
    "x": 26,
    "z": 51
  },
  {
    "x": 31,
    "z": 12
  },
  {
    "x": 76,
    "z": 41
  },
  {
    "x": 77,
    "z": 50
  },
  {
    "x": 41,
    "z": 13
  },
  {
    "x": 57,
    "z": 52
  },
  {
    "x": 14,
    "z": 41
  },
  {
    "x": 16,
    "z": 58
  },
  {
    "x": 19,
    "z": 17
  },
  {
    "x": 24,
    "z": 14
  },
  {
    "x": 36,
    "z": 15
  },
  {
    "x": 66,
    "z": 45
  },
  {
    "x": 66,
    "z": 56
  },
  {
    "x": 70,
    "z": 52
  },
  {
    "x": 75,
    "z": 62
  },
  {
    "x": 79,
    "z": 45
  },
  {
    "x": 79,
    "z": 58
  },
  {
    "x": 8,
    "z": 53
  },
  {
    "x": 17,
    "z": 44
  },
  {
    "x": 20,
    "z": 41
  },
  {
    "x": 27,
    "z": 10
  },
  {
    "x": 28,
    "z": 46
  },
  {
    "x": 32,
    "z": 17
  },
  {
    "x": 56,
    "z": 42
  },
  {
    "x": 56,
    "z": 57
  },
  {
    "x": 58,
    "z": 46
  },
  {
    "x": 59,
    "z": 39
  },
  {
    "x": 60,
    "z": 64
  },
  {
    "x": 64,
    "z": 40
  },
  {
    "x": 64,
    "z": 61
  },
  {
    "x": 69,
    "z": 42
  },
  {
    "x": 70,
    "z": 58
  },
  {
    "x": 72,
    "z": 39
  },
  {
    "x": 80,
    "z": 53
  }
];
export function getBuilder5GranitewindFrozen(){const base=getBuilderCSession47EarlyOrientationSuccessors().find(b=>b.id==='r2:market-square:mountain:large:01');if(!base)throw Error('missing original alternate');const key=v=>[v.x,v.y,v.z].join(','),occupied=new Set(base.voxels.map(key)),added=PIERS.flatMap(({x,z})=>[2,3,4,5].map(y=>({x,y,z,kind:'wall',material:'pack2:013',role:'B5 S01 bounded roof bearing pier'})));if(added.length!==180||added.some(v=>occupied.has(key(v)))||new Set(added.map(key)).size!==180)throw Error('frozen plan mismatch');return {...base,voxels:[...base.voxels,...added].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x),sourceSupportAudits:[...base.sourceSupportAudits,...PIERS.map(({x,z})=>({x,z,roofElevation:6}))]};}

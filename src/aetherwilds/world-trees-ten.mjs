// AW20 monumental tree foundations with internal voxel-only walking witnesses.
export const WORLD_TREE_NAMES=Object.freeze(['Crownroot','Elder Spire','Twilight Bough','Silver Crown','Grand Heartwood','Evergreen Citadel']);
const wtKey=(x,y,z)=>[x,y,z].join(',');
export function worldTree10(b){
 if(!Number.isInteger(b)||b<0||b>5)throw RangeError('variant');
 const r=[7,8,9,7,8,9][b],loops=[2,2,2,3,3,3][b],cells=new Map(),route=[];
 const put=(x,y,z,material)=>cells.set(wtKey(x,y,z),Object.freeze({x,y,z,material}));
 const bark='aw:worldwood-heart',leaf='aw:worldwood-leaf',deck='aw:canopy-deck';
 const perimeter=[];for(let z=0;z<=r;z++)perimeter.push([r,z]);for(let x=r-1;x>=-r;x--)perimeter.push([x,r]);for(let z=r-1;z>=-r;z--)perimeter.push([-r,z]);for(let x=-r+1;x<=r;x++)perimeter.push([x,-r]);for(let z=-r+1;z<0;z++)perimeter.push([r,z]);
 const count=perimeter.length*loops,H=Math.floor(count/2);
 for(let y=0;y<=H+12;y++)for(let z=-r+1;z<r;z++)for(let x=-r+1;x<r;x++)put(x,y,z,bark);
 for(let k=0;k<=count;k++){const [x,z]=perimeter[k%perimeter.length],y=Math.floor(k/2);route.push(Object.freeze({x,y,z}));put(x,y,z,deck);
 // Corner decks receive a side connection without filling the preceding step headroom.
 if(Math.abs(x)===r&&Math.abs(z)===r)put(x,y-1,z,bark);
 if(y>0)put(x,y-1,z,bark);
 }
 // Connected buttress roots on ground and monumental foliage above the village.
 for(let i=0;i<4;i++)for(let q=r-1;q<=r+5+b;q++)for(let v=-2;v<=2;v++)put(i%2===0?(i===0?q:-q):v,0,i%2===1?(i===1?q:-q):v,bark);
 for(let y=H+9;y<=H+20+b;y++)for(let z=-r-5;z<=r+5;z++)for(let x=-r-5;x<=r+5;x++)if((x/(r+5))**2+(z/(r+4))**2+((y-H-15)/(7+b))**2<1&&!cells.has(wtKey(x,y,z)))put(x,y,z,leaf);
 // A side deck and two dwellings, separated from the climb.
 for(let x=r+1;x<=r+19;x++)for(let z=-7;z<=7;z++)put(x,H,z,deck);
 for(const z0 of [-4,4])for(let x=r+6;x<=r+16;x++)for(let z=z0-3;z<=z0+3;z++){
 if(x===r+6||x===r+16||z===z0-3||z===z0+3)for(let y=H+1;y<=H+4;y++)if(!(x===r+6&&z===z0&&y<=H+3))put(x,y,z,bark);
 put(x,H+5,z,leaf);
 }
 // Two doorways lead off the deck; keep the entire stair/headroom corridor clear.
 for(const v of route)for(let d=1;d<=2;d++)cells.delete(wtKey(v.x,v.y+d,v.z));
 return Object.freeze({id:'aw:world-tree:'+b,name:WORLD_TREE_NAMES[b],height:H+20+b,deckY:H,cells:Object.freeze([...cells.values()]),route:Object.freeze(route),homes:Object.freeze([-4,4].map(z=>Object.freeze({x:r+8,y:H+1,z}))),deckEntry:Object.freeze({x:r+1,y:H+1,z:0})});
}
export function auditWorldTree10(a){
 const cells=new Set(a.cells.map(v=>wtKey(v.x,v.y,v.z))),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 const q=a.cells.filter(v=>v.y===0).map(v=>[v.x,v.y,v.z]),seen=new Set(q.map(v=>wtKey(...v)));
 for(let i=0;i<q.length;i++)for(const d of dirs){const v=q[i].map((x,j)=>x+d[j]),k=wtKey(...v);if(cells.has(k)&&!seen.has(k)){seen.add(k);q.push(v);}}
 const clear=v=>cells.has(wtKey(v.x,v.y,v.z))&&!cells.has(wtKey(v.x,v.y+1,v.z))&&!cells.has(wtKey(v.x,v.y+2,v.z));
 const walk=new Set(a.cells.filter(v=>v.y===a.deckY&&clear(v)).map(v=>wtKey(v.x,v.y+1,v.z))),start=[a.deckEntry.x,a.deckEntry.y,a.deckEntry.z],reach=new Set([wtKey(...start)]),queue=[start];
 for(let i=0;i<queue.length;i++)for(const d of dirs.filter(d=>d[1]===0)){const v=queue[i].map((x,j)=>x+d[j]),k=wtKey(...v);if(walk.has(k)&&!reach.has(k)){reach.add(k);queue.push(v);}}
 return {cells:cells.size,grounded:seen.size,route:a.route.length,clear:a.route.filter(clear).length,steps:a.route.slice(1).filter((v,i)=>Math.abs(v.x-a.route[i].x)+Math.abs(v.z-a.route[i].z)===1&&Math.abs(v.y-a.route[i].y)<=1).length,homes:a.homes.filter(v=>reach.has(wtKey(v.x,v.y,v.z))).length,deckEntry:walk.has(wtKey(...start))};
}

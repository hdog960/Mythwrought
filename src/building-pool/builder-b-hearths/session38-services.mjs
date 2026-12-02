// HB3 S38 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
  {
    "category": "stable",
    "biome": "mountain",
    "size": "small",
    "index": 2,
    "title": "Slatehoof Switchback Stable",
    "w": 46,
    "h": 23,
    "d": 41,
    "program": "Long uphill stall hall with offset ends, west entry and saddle room, north hay gallery and south shelter; inert service",
    "wings": [
      {
        "r": [
          5,
          14,
          38,
          23
        ],
        "y": 11
      },
      {
        "r": [
          7,
          5,
          18,
          13
        ],
        "y": 8
      },
      {
        "r": [
          28,
          24,
          40,
          36
        ],
        "y": 14
      }
    ],
    "walls": [
      [
        "x",
        15,
        15,
        22,
        [
          19
        ]
      ],
      [
        "x",
        27,
        15,
        22,
        [
          20
        ]
      ],
      [
        "z",
        14,
        8,
        17,
        [
          12
        ]
      ],
      [
        "z",
        23,
        29,
        37,
        [
          33
        ]
      ]
    ],
    "rooms": [
      {
        "id": "arrival",
        "min": [
          6,
          1,
          15
        ],
        "max": [
          15,
          5,
          23
        ]
      },
      {
        "id": "saddle",
        "min": [
          16,
          1,
          15
        ],
        "max": [
          27,
          5,
          23
        ]
      },
      {
        "id": "long-stall",
        "min": [
          28,
          1,
          15
        ],
        "max": [
          38,
          5,
          23
        ]
      },
      {
        "id": "hay",
        "min": [
          8,
          1,
          6
        ],
        "max": [
          18,
          5,
          14
        ]
      },
      {
        "id": "sheltered-stall",
        "min": [
          29,
          1,
          24
        ],
        "max": [
          40,
          5,
          36
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "arrival",
        "at": [
          5,
          1,
          19
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "arrival",
        "to": "saddle",
        "at": [
          15,
          1,
          19
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "saddle",
        "to": "long-stall",
        "at": [
          27,
          1,
          20
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "arrival",
        "to": "hay",
        "at": [
          12,
          1,
          14
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "long-stall",
        "to": "sheltered-stall",
        "at": [
          33,
          1,
          23
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        5,
        16,
        "west"
      ],
      [
        5,
        22,
        "west"
      ],
      [
        22,
        14,
        "north"
      ],
      [
        25,
        23,
        "south"
      ],
      [
        31,
        14,
        "north"
      ],
      [
        38,
        17,
        "east"
      ],
      [
        7,
        8,
        "west"
      ],
      [
        11,
        5,
        "north"
      ],
      [
        16,
        5,
        "north"
      ],
      [
        18,
        9,
        "east"
      ],
      [
        28,
        28,
        "west"
      ],
      [
        28,
        33,
        "west"
      ],
      [
        32,
        36,
        "south"
      ],
      [
        37,
        36,
        "south"
      ],
      [
        40,
        28,
        "east"
      ],
      [
        40,
        33,
        "east"
      ],
      [
        8,
        23,
        "south"
      ]
    ],
    "posts": [
      [
        8,
        17
      ],
      [
        12,
        21
      ],
      [
        20,
        17
      ],
      [
        23,
        21
      ],
      [
        30,
        17
      ],
      [
        36,
        21
      ],
      [
        10,
        8
      ],
      [
        15,
        11
      ],
      [
        31,
        27
      ],
      [
        37,
        30
      ],
      [
        32,
        34
      ]
    ],
    "fixtures": [
      [
        10,
        19,
        "arrival-bench",
        "pack4:059"
      ],
      [
        21,
        19,
        "saddle-rack",
        "pack4:057"
      ],
      [
        34,
        18,
        "stall-rack",
        "pack4:057"
      ],
      [
        13,
        9,
        "hay-table",
        "pack4:058"
      ],
      [
        35,
        29,
        "shelter-bench",
        "pack4:059"
      ]
    ]
  },
  {
    "category": "lighthouse",
    "biome": "snow",
    "size": "small",
    "index": 4,
    "title": "Ivorywake Twin-Court Signal House",
    "w": 44,
    "h": 32,
    "d": 43,
    "program": "Broad northern windbreak court, eastern keeper annex and narrow southern signal-neck to tall square beacon chamber; inert unpowered signal; isolated corner converted to a grounded structural post before admission",
    "wings": [
      {
        "r": [
          5,
          5,
          28,
          19
        ],
        "y": 9
      },
      {
        "r": [
          29,
          9,
          38,
          22
        ],
        "y": 12
      },
      {
        "r": [
          16,
          20,
          23,
          27
        ],
        "y": 8
      },
      {
        "r": [
          10,
          28,
          30,
          39
        ],
        "y": 25
      }
    ],
    "walls": [
      [
        "x",
        16,
        6,
        18,
        [
          12
        ]
      ],
      [
        "x",
        28,
        10,
        18,
        [
          14
        ]
      ],
      [
        "z",
        19,
        17,
        22,
        [
          20
        ]
      ],
      [
        "z",
        28,
        17,
        22,
        [
          20
        ]
      ]
    ],
    "rooms": [
      {
        "id": "windbreak",
        "min": [
          6,
          1,
          6
        ],
        "max": [
          16,
          5,
          19
        ]
      },
      {
        "id": "charts",
        "min": [
          17,
          1,
          6
        ],
        "max": [
          28,
          5,
          19
        ]
      },
      {
        "id": "keepers",
        "min": [
          29,
          1,
          10
        ],
        "max": [
          38,
          5,
          22
        ]
      },
      {
        "id": "signal-neck",
        "min": [
          17,
          1,
          20
        ],
        "max": [
          23,
          5,
          28
        ]
      },
      {
        "id": "beacon",
        "min": [
          11,
          1,
          29
        ],
        "max": [
          30,
          5,
          39
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "windbreak",
        "at": [
          5,
          1,
          12
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "windbreak",
        "to": "charts",
        "at": [
          16,
          1,
          12
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "charts",
        "to": "keepers",
        "at": [
          28,
          1,
          14
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "charts",
        "to": "signal-neck",
        "at": [
          20,
          1,
          19
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "signal-neck",
        "to": "beacon",
        "at": [
          20,
          1,
          28
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        5,
        8,
        "west"
      ],
      [
        5,
        16,
        "west"
      ],
      [
        10,
        5,
        "north"
      ],
      [
        22,
        5,
        "north"
      ],
      [
        26,
        5,
        "north"
      ],
      [
        9,
        19,
        "south"
      ],
      [
        14,
        19,
        "south"
      ],
      [
        29,
        9,
        "north"
      ],
      [
        34,
        9,
        "north"
      ],
      [
        38,
        12,
        "east"
      ],
      [
        38,
        19,
        "east"
      ],
      [
        34,
        22,
        "south"
      ],
      [
        16,
        24,
        "west"
      ],
      [
        23,
        24,
        "east"
      ],
      [
        10,
        32,
        "west"
      ],
      [
        15,
        39,
        "south"
      ],
      [
        26,
        39,
        "south"
      ],
      [
        30,
        34,
        "east"
      ]
    ],
    "posts": [
      [
        8,
        8
      ],
      [
        12,
        16
      ],
      [
        19,
        8
      ],
      [
        24,
        16
      ],
      [
        32,
        11
      ],
      [
        35,
        19
      ],
      [
        17,
        23
      ],
      [
        22,
        25
      ],
      [
        13,
        31
      ],
      [
        27,
        31
      ],
      [
        15,
        36
      ],
      [
        25,
        36
      ],
      [
        16,
        19
      ]
    ],
    "fixtures": [
      [
        10,
        12,
        "windbreak-bench",
        "pack4:059"
      ],
      [
        21,
        12,
        "chart-table",
        "pack4:058"
      ],
      [
        34,
        15,
        "keeper-rack",
        "pack4:057"
      ],
      [
        19,
        24,
        "signal-rack",
        "pack4:057"
      ],
      [
        20,
        34,
        "beacon-table",
        "pack4:058"
      ]
    ]
  }
];
function build(s){
 const foot=new Set(),map=new Map(),roofs=new Map(),k=(x,z)=>x+','+z,has=(x,z)=>foot.has(k(x,z));
 const put=(x,y,z,role,asset='live:wood',orientation='none',extra={})=>{const at=[x,y,z],id=key(at);if(at.some((n,i)=>!Number.isInteger(n)||n<0||n>=[s.w,s.h,s.d][i])||map.has(id))throw Error('Invalid occupied cell '+id);map.set(id,{at,role,asset,orientation,occupancy:asset.startsWith('live:')?full:{kind:'unresolved',bounds:null,reason:'Physical producer, mount, load and live acceptance pending'},...extra});};
 const clear=(x,y,z)=>!map.has(key([x,y,z])),cut=(x,y,z)=>map.delete(key([x,y,z]));
 for(const {r:[a,b,c,d]} of s.wings)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)foot.add(k(x,z));
 for(const q of foot){const [x,z]=q.split(',').map(Number);put(x,0,z,'foundation','live:stone');if(!has(x-1,z)||!has(x+1,z)||!has(x,z-1)||!has(x,z+1))for(let y=1;y<=5;y++)put(x,y,z,'wall','live:wood');}
 for(const [axis,f,a,b,gaps] of s.walls)for(let n=a;n<=b;n++){const x=axis==='x'?f:n,z=axis==='z'?f:n;if(!has(x,z)||gaps.includes(n))continue;for(let y=1;y<=4;y++)if(clear(x,y,z))put(x,y,z,'partition');}
 for(const p of s.portals){const [x,,z]=p.at;if(!has(x,z))throw Error('Portal outside floor');for(const y of [1,2])cut(x,y,z);}
 for(const [x,z,dir] of s.windows){const wall=map.get(key([x,2,z]));if(wall?.role!=='wall')throw Error('Window lacks actual exterior '+k(x,z));cut(x,2,z);put(x,2,z,'window','pack4:030',dir,{verticalOpening:true});}
 for(const {r:[a,b,c,d],y:base} of s.wings)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){const y=base+Math.floor(Math.min(x-a,c-x,z-b,d-z)/5);roofs.set(k(x,z),Math.max(roofs.get(k(x,z))??0,y));}
 for(const [q,y] of roofs){const [x,z]=q.split(',').map(Number);put(x,y-1,z,'support','live:wood','none',{roofBacking:true});put(x,y,z,'roof','pack3:026','north');}
 for(const [x,z] of s.posts){const y=roofs.get(k(x,z));if(!y)throw Error('Post outside roof');for(let j=1;j<y;j++)if(clear(x,j,z))put(x,j,z,'support','live:wood','none',{groundedPost:true});}
 for(const [x,z,purpose,asset] of s.fixtures){if(!has(x,z)||!clear(x,1,z)||!clear(x,2,z))throw Error('Fixture blocked '+k(x,z));put(x,1,z,'furnishing',asset,'north',{purpose,inert:true});}
 const walkable=[];for(const q of foot){const [x,z]=q.split(',').map(Number);if(clear(x,1,z)&&clear(x,2,z))walkable.push([x,1,z]);}
 const dependencies=[...new Set([...map.values()].filter(p=>!p.asset.startsWith('live:')).map(p=>p.asset))].sort().map(asset=>({asset,status:'unresolved',requires:['exact producer visible/collision bounds and orientation','mount, structural load and schema-1 live acceptance']}));
 return {schema:'mythwrought.building-pool.roadmap-1.v1',id:'r1:'+s.category+':'+s.biome+':'+s.size+':'+String(s.index).padStart(3,'0'),category:s.category,biome:s.biome,size:s.size,index:s.index,title:s.title,status:'candidate',frame:'local-x-east-y-up-z-south',footprint:{width:s.w,height:s.h,depth:s.d},placements:[...map.values()],walkable,rooms:s.rooms,portals:s.portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,designMethod:'fixed coordinate original regional service',structuralApproval:false,weatherproofApproval:false,creatorApproval:false,sourceWings:s.wings},worldPlacement:false,liveIntegration:false};
}
export function getHearthsSession38Services(){return specs.map(build);}

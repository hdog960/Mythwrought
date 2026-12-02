// HB3 S37 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
  {
    "category": "stable",
    "biome": "enchanted-forest",
    "size": "small",
    "index": 3,
    "title": "Bramblemane Split Stall House",
    "w": 43,
    "h": 21,
    "d": 39,
    "program": "offset transverse passage, northern tack wing and separate southern feed wing, eastern stall chamber; no animal simulation; extended south feed wing and deeper eastern stall hall",
    "wings": [
      {
        "r": [
          4,
          16,
          29,
          27
        ],
        "y": 10
      },
      {
        "r": [
          8,
          5,
          19,
          15
        ],
        "y": 8
      },
      {
        "r": [
          20,
          28,
          33,
          37
        ],
        "y": 12
      },
      {
        "r": [
          30,
          18,
          41,
          26
        ],
        "y": 9
      }
    ],
    "walls": [
      [
        "x",
        15,
        17,
        26,
        [
          22
        ]
      ],
      [
        "z",
        16,
        9,
        14,
        [
          12
        ]
      ],
      [
        "z",
        27,
        21,
        28,
        [
          24
        ]
      ],
      [
        "x",
        29,
        19,
        25,
        [
          22
        ]
      ]
    ],
    "rooms": [
      {
        "id": "arrival",
        "min": [
          5,
          1,
          17
        ],
        "max": [
          15,
          5,
          27
        ]
      },
      {
        "id": "passage",
        "min": [
          16,
          1,
          17
        ],
        "max": [
          29,
          5,
          27
        ]
      },
      {
        "id": "tack",
        "min": [
          9,
          1,
          6
        ],
        "max": [
          19,
          5,
          16
        ]
      },
      {
        "id": "feed",
        "min": [
          21,
          1,
          28
        ],
        "max": [
          33,
          5,
          37
        ]
      },
      {
        "id": "stall",
        "min": [
          30,
          1,
          19
        ],
        "max": [
          41,
          5,
          26
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "arrival",
        "at": [
          4,
          1,
          22
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "arrival",
        "to": "passage",
        "at": [
          15,
          1,
          22
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "arrival",
        "to": "tack",
        "at": [
          12,
          1,
          16
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "passage",
        "to": "feed",
        "at": [
          24,
          1,
          27
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "passage",
        "to": "stall",
        "at": [
          29,
          1,
          22
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        4,
        19,
        "west"
      ],
      [
        4,
        25,
        "west"
      ],
      [
        6,
        16,
        "north"
      ],
      [
        9,
        27,
        "south"
      ],
      [
        17,
        27,
        "south"
      ],
      [
        24,
        16,
        "north"
      ],
      [
        8,
        8,
        "west"
      ],
      [
        12,
        5,
        "north"
      ],
      [
        17,
        5,
        "north"
      ],
      [
        19,
        10,
        "east"
      ],
      [
        20,
        31,
        "west"
      ],
      [
        24,
        37,
        "south"
      ],
      [
        30,
        37,
        "south"
      ],
      [
        33,
        32,
        "east"
      ],
      [
        34,
        18,
        "north"
      ],
      [
        41,
        21,
        "east"
      ],
      [
        34,
        26,
        "south"
      ]
    ],
    "posts": [
      [
        7,
        19
      ],
      [
        12,
        24
      ],
      [
        19,
        19
      ],
      [
        26,
        24
      ],
      [
        11,
        8
      ],
      [
        16,
        12
      ],
      [
        23,
        30
      ],
      [
        30,
        32
      ],
      [
        35,
        24
      ],
      [
        30,
        35
      ],
      [
        39,
        23
      ]
    ],
    "fixtures": [
      [
        10,
        22,
        "arrival-bench",
        "pack4:059"
      ],
      [
        22,
        21,
        "passage-rack",
        "pack4:057"
      ],
      [
        13,
        10,
        "tack-rack",
        "pack4:057"
      ],
      [
        26,
        31,
        "feed-rack",
        "pack4:057"
      ],
      [
        34,
        21,
        "stall-table",
        "pack4:058"
      ]
    ]
  },
  {
    "category": "lighthouse",
    "biome": "mountain",
    "size": "small",
    "index": 2,
    "title": "Cragspire Offset Signal House",
    "w": 44,
    "h": 29,
    "d": 39,
    "program": "north-south signal spine with western landing, northeast chart annex and southern tall unpowered beacon core",
    "wings": [
      {
        "r": [
          17,
          4,
          30,
          27
        ],
        "y": 11
      },
      {
        "r": [
          5,
          13,
          16,
          25
        ],
        "y": 8
      },
      {
        "r": [
          31,
          7,
          39,
          19
        ],
        "y": 9
      },
      {
        "r": [
          13,
          28,
          28,
          34
        ],
        "y": 22
      }
    ],
    "walls": [
      [
        "z",
        14,
        18,
        29,
        [
          24
        ]
      ],
      [
        "x",
        17,
        14,
        24,
        [
          20
        ]
      ],
      [
        "x",
        30,
        8,
        13,
        [
          11
        ]
      ],
      [
        "z",
        27,
        18,
        27,
        [
          23
        ]
      ]
    ],
    "rooms": [
      {
        "id": "charts",
        "min": [
          18,
          1,
          5
        ],
        "max": [
          30,
          5,
          14
        ]
      },
      {
        "id": "keepers",
        "min": [
          18,
          1,
          15
        ],
        "max": [
          30,
          5,
          27
        ]
      },
      {
        "id": "landing",
        "min": [
          6,
          1,
          14
        ],
        "max": [
          17,
          5,
          25
        ]
      },
      {
        "id": "records",
        "min": [
          31,
          1,
          8
        ],
        "max": [
          39,
          5,
          19
        ]
      },
      {
        "id": "beacon-base",
        "min": [
          14,
          1,
          28
        ],
        "max": [
          28,
          5,
          34
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "landing",
        "at": [
          5,
          1,
          20
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "landing",
        "to": "keepers",
        "at": [
          17,
          1,
          20
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "keepers",
        "to": "charts",
        "at": [
          24,
          1,
          14
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "charts",
        "to": "records",
        "at": [
          30,
          1,
          11
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "keepers",
        "to": "beacon-base",
        "at": [
          23,
          1,
          27
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        20,
        4,
        "north"
      ],
      [
        27,
        4,
        "north"
      ],
      [
        17,
        8,
        "west"
      ],
      [
        5,
        16,
        "west"
      ],
      [
        5,
        23,
        "west"
      ],
      [
        10,
        13,
        "north"
      ],
      [
        10,
        25,
        "south"
      ],
      [
        17,
        26,
        "west"
      ],
      [
        30,
        23,
        "east"
      ],
      [
        34,
        7,
        "north"
      ],
      [
        39,
        11,
        "east"
      ],
      [
        39,
        17,
        "east"
      ],
      [
        35,
        19,
        "south"
      ],
      [
        13,
        30,
        "west"
      ],
      [
        17,
        34,
        "south"
      ],
      [
        25,
        34,
        "south"
      ],
      [
        28,
        31,
        "east"
      ]
    ],
    "posts": [
      [
        20,
        8
      ],
      [
        27,
        10
      ],
      [
        20,
        18
      ],
      [
        27,
        23
      ],
      [
        8,
        16
      ],
      [
        13,
        23
      ],
      [
        34,
        10
      ],
      [
        36,
        16
      ],
      [
        17,
        30
      ],
      [
        25,
        32
      ]
    ],
    "fixtures": [
      [
        24,
        9,
        "chart-table",
        "pack4:058"
      ],
      [
        24,
        22,
        "keeper-bench",
        "pack4:059"
      ],
      [
        11,
        20,
        "landing-bench",
        "pack4:059"
      ],
      [
        35,
        13,
        "record-rack",
        "pack4:057"
      ],
      [
        21,
        31,
        "signal-table",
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
export function getHearthsSession37Services(){return specs.map(build);}

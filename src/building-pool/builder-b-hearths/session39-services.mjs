// HB3 S39 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
  {
    "category": "harbor-office",
    "biome": "mountain",
    "size": "small",
    "index": 2,
    "title": "Stonequill Cliff Ledger House",
    "w": 42,
    "h": 24,
    "d": 44,
    "program": "Narrow north-south cliffside dispatch spine, staggered western cargo counter, east archive and separate southern inspection court; inert civic service",
    "wings": [
      {
        "r": [
          16,
          4,
          25,
          36
        ],
        "y": 11
      },
      {
        "r": [
          4,
          8,
          15,
          18
        ],
        "y": 8
      },
      {
        "r": [
          26,
          18,
          37,
          31
        ],
        "y": 13
      },
      {
        "r": [
          10,
          37,
          29,
          41
        ],
        "y": 9
      }
    ],
    "walls": [
      [
        "z",
        15,
        17,
        24,
        [
          21
        ]
      ],
      [
        "x",
        16,
        9,
        14,
        [
          12
        ]
      ],
      [
        "x",
        25,
        19,
        30,
        [
          25
        ]
      ],
      [
        "z",
        36,
        17,
        24,
        [
          21
        ]
      ]
    ],
    "rooms": [
      {
        "id": "intake",
        "min": [
          17,
          1,
          5
        ],
        "max": [
          25,
          5,
          15
        ]
      },
      {
        "id": "dispatch",
        "min": [
          17,
          1,
          16
        ],
        "max": [
          25,
          5,
          36
        ]
      },
      {
        "id": "cargo",
        "min": [
          5,
          1,
          9
        ],
        "max": [
          16,
          5,
          18
        ]
      },
      {
        "id": "archive",
        "min": [
          26,
          1,
          19
        ],
        "max": [
          37,
          5,
          31
        ]
      },
      {
        "id": "inspection",
        "min": [
          11,
          1,
          37
        ],
        "max": [
          29,
          5,
          41
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "intake",
        "at": [
          21,
          1,
          4
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "dispatch",
        "at": [
          21,
          1,
          15
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "cargo",
        "at": [
          16,
          1,
          12
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "dispatch",
        "to": "archive",
        "at": [
          25,
          1,
          25
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "dispatch",
        "to": "inspection",
        "at": [
          21,
          1,
          36
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        18,
        4,
        "north"
      ],
      [
        24,
        4,
        "north"
      ],
      [
        16,
        6,
        "west"
      ],
      [
        25,
        9,
        "east"
      ],
      [
        4,
        11,
        "west"
      ],
      [
        4,
        16,
        "west"
      ],
      [
        9,
        8,
        "north"
      ],
      [
        10,
        18,
        "south"
      ],
      [
        16,
        23,
        "west"
      ],
      [
        16,
        32,
        "west"
      ],
      [
        25,
        34,
        "east"
      ],
      [
        30,
        18,
        "north"
      ],
      [
        37,
        22,
        "east"
      ],
      [
        37,
        28,
        "east"
      ],
      [
        32,
        31,
        "south"
      ],
      [
        10,
        39,
        "west"
      ],
      [
        16,
        41,
        "south"
      ],
      [
        26,
        41,
        "south"
      ],
      [
        29,
        39,
        "east"
      ]
    ],
    "posts": [
      [
        18,
        8
      ],
      [
        23,
        11
      ],
      [
        18,
        19
      ],
      [
        23,
        29
      ],
      [
        18,
        33
      ],
      [
        7,
        11
      ],
      [
        12,
        15
      ],
      [
        29,
        21
      ],
      [
        34,
        28
      ],
      [
        14,
        39
      ],
      [
        26,
        39
      ]
    ],
    "fixtures": [
      [
        21,
        9,
        "arrival-bench",
        "pack4:059"
      ],
      [
        21,
        23,
        "dispatch-table",
        "pack4:058"
      ],
      [
        10,
        13,
        "cargo-rack",
        "pack4:057"
      ],
      [
        31,
        25,
        "archive-rack",
        "pack4:057"
      ],
      [
        21,
        39,
        "inspection-table",
        "pack4:058"
      ]
    ]
  },
  {
    "category": "lighthouse",
    "biome": "snow",
    "size": "medium",
    "index": 3,
    "title": "Frostlantern Twin-Tower Watch House",
    "w": 63,
    "h": 38,
    "d": 51,
    "program": "Long east-west wind gallery, two unequal tower bases at opposite ends, north chart hall and south keeper wing; unpowered inert beacon structures",
    "wings": [
      {
        "r": [
          10,
          20,
          51,
          31
        ],
        "y": 12
      },
      {
        "r": [
          3,
          15,
          9,
          36
        ],
        "y": 26
      },
      {
        "r": [
          52,
          17,
          59,
          34
        ],
        "y": 32
      },
      {
        "r": [
          20,
          4,
          37,
          19
        ],
        "y": 10
      },
      {
        "r": [
          30,
          32,
          45,
          46
        ],
        "y": 15
      }
    ],
    "walls": [
      [
        "x",
        10,
        21,
        30,
        [
          25
        ]
      ],
      [
        "x",
        51,
        21,
        30,
        [
          25
        ]
      ],
      [
        "z",
        20,
        21,
        36,
        [
          28
        ]
      ],
      [
        "z",
        31,
        31,
        44,
        [
          38
        ]
      ]
    ],
    "rooms": [
      {
        "id": "gallery",
        "min": [
          11,
          1,
          21
        ],
        "max": [
          51,
          5,
          31
        ]
      },
      {
        "id": "west-tower",
        "min": [
          4,
          1,
          16
        ],
        "max": [
          10,
          5,
          36
        ]
      },
      {
        "id": "east-tower",
        "min": [
          52,
          1,
          18
        ],
        "max": [
          59,
          5,
          34
        ]
      },
      {
        "id": "charts",
        "min": [
          21,
          1,
          5
        ],
        "max": [
          37,
          5,
          20
        ]
      },
      {
        "id": "keepers",
        "min": [
          31,
          1,
          32
        ],
        "max": [
          45,
          5,
          46
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "gallery",
        "at": [
          15,
          1,
          20
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "gallery",
        "to": "west-tower",
        "at": [
          10,
          1,
          25
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "gallery",
        "to": "east-tower",
        "at": [
          51,
          1,
          25
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "gallery",
        "to": "charts",
        "at": [
          28,
          1,
          20
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "gallery",
        "to": "keepers",
        "at": [
          38,
          1,
          31
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        14,
        31,
        "south"
      ],
      [
        22,
        31,
        "south"
      ],
      [
        47,
        20,
        "north"
      ],
      [
        47,
        31,
        "south"
      ],
      [
        3,
        19,
        "west"
      ],
      [
        3,
        28,
        "west"
      ],
      [
        6,
        15,
        "north"
      ],
      [
        6,
        36,
        "south"
      ],
      [
        55,
        17,
        "north"
      ],
      [
        59,
        22,
        "east"
      ],
      [
        59,
        30,
        "east"
      ],
      [
        55,
        34,
        "south"
      ],
      [
        20,
        9,
        "west"
      ],
      [
        26,
        4,
        "north"
      ],
      [
        34,
        4,
        "north"
      ],
      [
        37,
        11,
        "east"
      ],
      [
        30,
        38,
        "west"
      ],
      [
        35,
        46,
        "south"
      ],
      [
        42,
        46,
        "south"
      ],
      [
        45,
        39,
        "east"
      ]
    ],
    "posts": [
      [
        14,
        23
      ],
      [
        18,
        28
      ],
      [
        25,
        23
      ],
      [
        33,
        28
      ],
      [
        41,
        23
      ],
      [
        48,
        28
      ],
      [
        5,
        19
      ],
      [
        7,
        30
      ],
      [
        54,
        21
      ],
      [
        57,
        29
      ],
      [
        23,
        8
      ],
      [
        33,
        8
      ],
      [
        23,
        16
      ],
      [
        34,
        16
      ],
      [
        33,
        36
      ],
      [
        42,
        36
      ],
      [
        34,
        43
      ],
      [
        42,
        43
      ]
    ],
    "fixtures": [
      [
        20,
        25,
        "gallery-table",
        "pack4:058"
      ],
      [
        6,
        24,
        "west-signal-rack",
        "pack4:057"
      ],
      [
        55,
        25,
        "east-signal-rack",
        "pack4:057"
      ],
      [
        28,
        11,
        "chart-table",
        "pack4:058"
      ],
      [
        38,
        39,
        "keeper-bench",
        "pack4:059"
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
export function getHearthsSession39Services(){return specs.map(build);}

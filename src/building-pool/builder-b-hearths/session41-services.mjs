// HB3 S41 original regional services, independent source-only coordinate plans.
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
    "size": "medium",
    "index": 5,
    "title": "Cloudrein Crosswind Mule Court",
    "w": 65,
    "h": 32,
    "d": 54,
    "program": "Long east-west crosswind hall, deep northwest stall range, southeast fodder lodge and narrow southern dispatch spur; inert pack animal service",
    "wings": [
      {
        "r": [
          5,
          24,
          55,
          33
        ],
        "y": 13
      },
      {
        "r": [
          6,
          5,
          23,
          23
        ],
        "y": 17
      },
      {
        "r": [
          25,
          12,
          36,
          23
        ],
        "y": 10
      },
      {
        "r": [
          37,
          34,
          57,
          48
        ],
        "y": 12
      },
      {
        "r": [
          12,
          34,
          22,
          45
        ],
        "y": 9
      }
    ],
    "walls": [
      [
        "x",
        24,
        25,
        32,
        [
          29
        ]
      ],
      [
        "x",
        40,
        25,
        32,
        [
          29
        ]
      ],
      [
        "z",
        24,
        7,
        22,
        [
          15
        ]
      ],
      [
        "z",
        24,
        26,
        35,
        [
          30
        ]
      ],
      [
        "z",
        33,
        13,
        21,
        [
          17
        ]
      ],
      [
        "z",
        33,
        41,
        54,
        [
          48
        ]
      ]
    ],
    "rooms": [
      {
        "id": "west-hall",
        "min": [
          6,
          1,
          25
        ],
        "max": [
          24,
          5,
          33
        ]
      },
      {
        "id": "middle-hall",
        "min": [
          25,
          1,
          25
        ],
        "max": [
          40,
          5,
          33
        ]
      },
      {
        "id": "east-hall",
        "min": [
          41,
          1,
          25
        ],
        "max": [
          55,
          5,
          33
        ]
      },
      {
        "id": "stall-range",
        "min": [
          7,
          1,
          6
        ],
        "max": [
          23,
          5,
          24
        ]
      },
      {
        "id": "harness",
        "min": [
          26,
          1,
          13
        ],
        "max": [
          36,
          5,
          24
        ]
      },
      {
        "id": "dispatch",
        "min": [
          13,
          1,
          34
        ],
        "max": [
          22,
          5,
          45
        ]
      },
      {
        "id": "fodder",
        "min": [
          38,
          1,
          34
        ],
        "max": [
          57,
          5,
          48
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "west-hall",
        "at": [
          5,
          1,
          29
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-hall",
        "to": "middle-hall",
        "at": [
          24,
          1,
          29
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "middle-hall",
        "to": "east-hall",
        "at": [
          40,
          1,
          29
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-hall",
        "to": "stall-range",
        "at": [
          15,
          1,
          24
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "middle-hall",
        "to": "harness",
        "at": [
          30,
          1,
          24
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-hall",
        "to": "dispatch",
        "at": [
          17,
          1,
          33
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "east-hall",
        "to": "fodder",
        "at": [
          48,
          1,
          33
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        5,
        26,
        "west"
      ],
      [
        5,
        32,
        "west"
      ],
      [
        28,
        33,
        "south"
      ],
      [
        35,
        33,
        "south"
      ],
      [
        46,
        24,
        "north"
      ],
      [
        53,
        24,
        "north"
      ],
      [
        55,
        28,
        "east"
      ],
      [
        6,
        10,
        "west"
      ],
      [
        6,
        18,
        "west"
      ],
      [
        12,
        5,
        "north"
      ],
      [
        20,
        5,
        "north"
      ],
      [
        23,
        10,
        "east"
      ],
      [
        23,
        19,
        "east"
      ],
      [
        25,
        16,
        "west"
      ],
      [
        30,
        12,
        "north"
      ],
      [
        36,
        17,
        "east"
      ],
      [
        12,
        38,
        "west"
      ],
      [
        16,
        45,
        "south"
      ],
      [
        22,
        40,
        "east"
      ],
      [
        37,
        40,
        "west"
      ],
      [
        43,
        48,
        "south"
      ],
      [
        53,
        48,
        "south"
      ],
      [
        57,
        39,
        "east"
      ],
      [
        57,
        45,
        "east"
      ]
    ],
    "posts": [
      [
        9,
        27
      ],
      [
        20,
        27
      ],
      [
        27,
        27
      ],
      [
        36,
        30
      ],
      [
        43,
        27
      ],
      [
        52,
        30
      ],
      [
        9,
        9
      ],
      [
        19,
        9
      ],
      [
        10,
        16
      ],
      [
        19,
        20
      ],
      [
        28,
        15
      ],
      [
        33,
        20
      ],
      [
        15,
        37
      ],
      [
        20,
        42
      ],
      [
        40,
        37
      ],
      [
        49,
        38
      ],
      [
        54,
        42
      ],
      [
        42,
        45
      ],
      [
        51,
        45
      ]
    ],
    "fixtures": [
      [
        14,
        29,
        "arrival-bench",
        "pack4:059"
      ],
      [
        31,
        29,
        "central-table",
        "pack4:058"
      ],
      [
        47,
        29,
        "dispatch-table",
        "pack4:058"
      ],
      [
        15,
        14,
        "stall-rack",
        "pack4:057"
      ],
      [
        30,
        18,
        "harness-rack",
        "pack4:057"
      ],
      [
        17,
        40,
        "dispatch-rack",
        "pack4:057"
      ],
      [
        47,
        42,
        "fodder-rack",
        "pack4:057"
      ]
    ]
  },
  {
    "category": "lighthouse",
    "biome": "enchanted-forest",
    "size": "medium",
    "index": 2,
    "title": "Moonfern Forked Beacon Archive",
    "w": 66,
    "h": 38,
    "d": 57,
    "program": "Stepped north-south root corridor between low west chart court and east beacon tower; connected south keeper chambers; unlit inert beacon",
    "wings": [
      {
        "r": [
          25,
          5,
          36,
          18
        ],
        "y": 11
      },
      {
        "r": [
          20,
          19,
          41,
          28
        ],
        "y": 13
      },
      {
        "r": [
          30,
          29,
          45,
          39
        ],
        "y": 15
      },
      {
        "r": [
          41,
          6,
          57,
          18
        ],
        "y": 30
      },
      {
        "r": [
          37,
          15,
          40,
          18
        ],
        "y": 10
      },
      {
        "r": [
          5,
          20,
          19,
          34
        ],
        "y": 10
      },
      {
        "r": [
          19,
          35,
          29,
          46
        ],
        "y": 9
      },
      {
        "r": [
          30,
          40,
          45,
          51
        ],
        "y": 12
      },
      {
        "r": [
          46,
          29,
          57,
          41
        ],
        "y": 18
      }
    ],
    "walls": [
      [
        "z",
        18,
        26,
        35,
        [
          31
        ]
      ],
      [
        "z",
        28,
        31,
        40,
        [
          35
        ]
      ],
      [
        "x",
        20,
        21,
        27,
        [
          24
        ]
      ],
      [
        "x",
        36,
        15,
        17,
        [
          16
        ]
      ],
      [
        "x",
        40,
        15,
        17,
        [
          16
        ]
      ],
      [
        "x",
        30,
        36,
        39,
        [
          37
        ]
      ],
      [
        "z",
        39,
        31,
        44,
        [
          35
        ]
      ],
      [
        "x",
        45,
        30,
        38,
        [
          34
        ]
      ]
    ],
    "rooms": [
      {
        "id": "intake",
        "min": [
          26,
          1,
          6
        ],
        "max": [
          36,
          5,
          18
        ]
      },
      {
        "id": "junction",
        "min": [
          21,
          1,
          19
        ],
        "max": [
          41,
          5,
          28
        ]
      },
      {
        "id": "south-corridor",
        "min": [
          31,
          1,
          29
        ],
        "max": [
          45,
          5,
          39
        ]
      },
      {
        "id": "west-chart",
        "min": [
          6,
          1,
          21
        ],
        "max": [
          20,
          5,
          34
        ]
      },
      {
        "id": "beacon-link",
        "min": [
          37,
          1,
          15
        ],
        "max": [
          40,
          5,
          19
        ]
      },
      {
        "id": "beacon",
        "min": [
          41,
          1,
          7
        ],
        "max": [
          57,
          5,
          18
        ]
      },
      {
        "id": "root-store",
        "min": [
          20,
          1,
          35
        ],
        "max": [
          30,
          5,
          46
        ]
      },
      {
        "id": "keeper",
        "min": [
          31,
          1,
          40
        ],
        "max": [
          45,
          5,
          51
        ]
      },
      {
        "id": "east-archive",
        "min": [
          46,
          1,
          30
        ],
        "max": [
          57,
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
          31,
          1,
          5
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "junction",
        "at": [
          31,
          1,
          18
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "junction",
        "to": "south-corridor",
        "at": [
          35,
          1,
          28
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "junction",
        "to": "west-chart",
        "at": [
          20,
          1,
          24
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "beacon-link",
        "at": [
          36,
          1,
          16
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "beacon-link",
        "to": "beacon",
        "at": [
          40,
          1,
          16
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "south-corridor",
        "to": "root-store",
        "at": [
          30,
          1,
          37
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "south-corridor",
        "to": "keeper",
        "at": [
          35,
          1,
          39
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "south-corridor",
        "to": "east-archive",
        "at": [
          45,
          1,
          34
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        27,
        5,
        "north"
      ],
      [
        34,
        5,
        "north"
      ],
      [
        25,
        9,
        "west"
      ],
      [
        36,
        10,
        "east"
      ],
      [
        20,
        19,
        "north"
      ],
      [
        22,
        28,
        "south"
      ],
      [
        41,
        22,
        "east"
      ],
      [
        5,
        24,
        "west"
      ],
      [
        5,
        31,
        "west"
      ],
      [
        10,
        20,
        "north"
      ],
      [
        15,
        20,
        "north"
      ],
      [
        10,
        34,
        "south"
      ],
      [
        15,
        34,
        "south"
      ],
      [
        45,
        6,
        "north"
      ],
      [
        53,
        6,
        "north"
      ],
      [
        57,
        10,
        "east"
      ],
      [
        57,
        16,
        "east"
      ],
      [
        49,
        18,
        "south"
      ],
      [
        19,
        39,
        "west"
      ],
      [
        22,
        46,
        "south"
      ],
      [
        27,
        46,
        "south"
      ],
      [
        30,
        49,
        "west"
      ],
      [
        34,
        51,
        "south"
      ],
      [
        42,
        51,
        "south"
      ],
      [
        45,
        46,
        "east"
      ],
      [
        50,
        29,
        "north"
      ],
      [
        57,
        33,
        "east"
      ],
      [
        57,
        38,
        "east"
      ],
      [
        51,
        41,
        "south"
      ]
    ],
    "posts": [
      [
        28,
        9
      ],
      [
        33,
        13
      ],
      [
        24,
        22
      ],
      [
        28,
        26
      ],
      [
        37,
        22
      ],
      [
        33,
        32
      ],
      [
        40,
        35
      ],
      [
        8,
        23
      ],
      [
        15,
        24
      ],
      [
        9,
        30
      ],
      [
        16,
        31
      ],
      [
        44,
        9
      ],
      [
        53,
        9
      ],
      [
        45,
        15
      ],
      [
        53,
        15
      ],
      [
        22,
        38
      ],
      [
        26,
        42
      ],
      [
        33,
        43
      ],
      [
        42,
        44
      ],
      [
        34,
        48
      ],
      [
        42,
        48
      ],
      [
        49,
        32
      ],
      [
        54,
        38
      ]
    ],
    "fixtures": [
      [
        31,
        11,
        "intake-bench",
        "pack4:059"
      ],
      [
        31,
        24,
        "junction-table",
        "pack4:058"
      ],
      [
        35,
        34,
        "corridor-table",
        "pack4:058"
      ],
      [
        12,
        27,
        "chart-rack",
        "pack4:057"
      ],
      [
        49,
        12,
        "beacon-rack",
        "pack4:057"
      ],
      [
        24,
        40,
        "root-rack",
        "pack4:057"
      ],
      [
        37,
        46,
        "keeper-bench",
        "pack4:059"
      ],
      [
        51,
        35,
        "archive-rack",
        "pack4:057"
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
export function getHearthsSession41Services(){return specs.map(build);}

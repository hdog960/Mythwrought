// HB3 S40 original regional services, independent source-only coordinate plans.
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
    "index": 1,
    "title": "Granitebridle Terraced Packhouse",
    "w": 61,
    "h": 28,
    "d": 55,
    "program": "North-south ascending packhouse spine, long western mule hall, offset eastern harness wing and broad lower feed terrace; separate upper intake and lower dispatch rooms; inert animal service",
    "wings": [
      {
        "r": [
          25,
          4,
          37,
          40
        ],
        "y": 13
      },
      {
        "r": [
          5,
          12,
          24,
          29
        ],
        "y": 10
      },
      {
        "r": [
          38,
          23,
          54,
          38
        ],
        "y": 16
      },
      {
        "r": [
          15,
          41,
          42,
          49
        ],
        "y": 11
      },
      {
        "r": [
          17,
          5,
          24,
          10
        ],
        "y": 9
      }
    ],
    "walls": [
      [
        "z",
        17,
        26,
        36,
        [
          31
        ]
      ],
      [
        "z",
        30,
        26,
        36,
        [
          31
        ]
      ],
      [
        "x",
        25,
        13,
        28,
        [
          21
        ]
      ],
      [
        "x",
        37,
        24,
        37,
        [
          26
        ]
      ],
      [
        "z",
        40,
        26,
        36,
        [
          31
        ]
      ],
      [
        "x",
        25,
        6,
        9,
        [
          8
        ]
      ]
    ],
    "rooms": [
      {
        "id": "intake",
        "min": [
          26,
          1,
          5
        ],
        "max": [
          37,
          5,
          17
        ]
      },
      {
        "id": "dispatch",
        "min": [
          26,
          1,
          18
        ],
        "max": [
          37,
          5,
          30
        ]
      },
      {
        "id": "lower-spine",
        "min": [
          26,
          1,
          31
        ],
        "max": [
          37,
          5,
          40
        ]
      },
      {
        "id": "mule-hall",
        "min": [
          6,
          1,
          13
        ],
        "max": [
          25,
          5,
          29
        ]
      },
      {
        "id": "harness",
        "min": [
          38,
          1,
          24
        ],
        "max": [
          54,
          5,
          38
        ]
      },
      {
        "id": "feed",
        "min": [
          16,
          1,
          41
        ],
        "max": [
          42,
          5,
          49
        ]
      },
      {
        "id": "tack",
        "min": [
          18,
          1,
          6
        ],
        "max": [
          25,
          5,
          10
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
          4
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "dispatch",
        "at": [
          31,
          1,
          17
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "dispatch",
        "to": "lower-spine",
        "at": [
          31,
          1,
          30
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "dispatch",
        "to": "mule-hall",
        "at": [
          25,
          1,
          21
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "dispatch",
        "to": "harness",
        "at": [
          37,
          1,
          26
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "lower-spine",
        "to": "feed",
        "at": [
          31,
          1,
          40
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "tack",
        "at": [
          25,
          1,
          8
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        27,
        4,
        "north"
      ],
      [
        35,
        4,
        "north"
      ],
      [
        37,
        9,
        "east"
      ],
      [
        37,
        15,
        "east"
      ],
      [
        5,
        16,
        "west"
      ],
      [
        5,
        24,
        "west"
      ],
      [
        12,
        12,
        "north"
      ],
      [
        20,
        12,
        "north"
      ],
      [
        12,
        29,
        "south"
      ],
      [
        21,
        29,
        "south"
      ],
      [
        25,
        35,
        "west"
      ],
      [
        44,
        23,
        "north"
      ],
      [
        51,
        23,
        "north"
      ],
      [
        54,
        28,
        "east"
      ],
      [
        54,
        35,
        "east"
      ],
      [
        45,
        38,
        "south"
      ],
      [
        51,
        38,
        "south"
      ],
      [
        15,
        45,
        "west"
      ],
      [
        22,
        49,
        "south"
      ],
      [
        35,
        49,
        "south"
      ],
      [
        42,
        45,
        "east"
      ],
      [
        17,
        7,
        "west"
      ],
      [
        20,
        5,
        "north"
      ]
    ],
    "posts": [
      [
        28,
        8
      ],
      [
        34,
        12
      ],
      [
        28,
        21
      ],
      [
        34,
        25
      ],
      [
        28,
        34
      ],
      [
        34,
        37
      ],
      [
        9,
        16
      ],
      [
        17,
        16
      ],
      [
        9,
        24
      ],
      [
        20,
        25
      ],
      [
        41,
        27
      ],
      [
        49,
        27
      ],
      [
        42,
        34
      ],
      [
        50,
        34
      ],
      [
        19,
        44
      ],
      [
        26,
        46
      ],
      [
        36,
        44
      ],
      [
        39,
        47
      ],
      [
        20,
        8
      ]
    ],
    "fixtures": [
      [
        31,
        10,
        "arrival-bench",
        "pack4:059"
      ],
      [
        30,
        23,
        "dispatch-table",
        "pack4:058"
      ],
      [
        31,
        35,
        "lower-rack",
        "pack4:057"
      ],
      [
        14,
        21,
        "mule-rack",
        "pack4:057"
      ],
      [
        46,
        31,
        "harness-rack",
        "pack4:057"
      ],
      [
        29,
        44,
        "feed-table",
        "pack4:058"
      ],
      [
        22,
        8,
        "tack-rack",
        "pack4:057"
      ]
    ]
  },
  {
    "category": "harbor-office",
    "biome": "snow",
    "size": "medium",
    "index": 3,
    "title": "Rimequay Broken-Crescent Ledger Hall",
    "w": 64,
    "h": 29,
    "d": 51,
    "program": "Broad bent quay gallery wrapping south and east, west receiving chamber, northern chart annex, southern inspection and offset northeast archive; unpowered inert civic service",
    "wings": [
      {
        "r": [
          5,
          21,
          42,
          31
        ],
        "y": 12
      },
      {
        "r": [
          32,
          8,
          42,
          20
        ],
        "y": 15
      },
      {
        "r": [
          8,
          8,
          23,
          20
        ],
        "y": 10
      },
      {
        "r": [
          14,
          32,
          29,
          45
        ],
        "y": 11
      },
      {
        "r": [
          43,
          10,
          57,
          26
        ],
        "y": 17
      },
      {
        "r": [
          43,
          27,
          55,
          36
        ],
        "y": 9
      }
    ],
    "walls": [
      [
        "x",
        17,
        22,
        30,
        [
          26
        ]
      ],
      [
        "x",
        31,
        22,
        30,
        [
          26
        ]
      ],
      [
        "z",
        21,
        9,
        22,
        [
          15
        ]
      ],
      [
        "z",
        21,
        33,
        41,
        [
          37
        ]
      ],
      [
        "z",
        31,
        18,
        28,
        [
          24
        ]
      ],
      [
        "x",
        42,
        11,
        19,
        [
          15
        ]
      ],
      [
        "x",
        42,
        28,
        30,
        [
          29
        ]
      ]
    ],
    "rooms": [
      {
        "id": "receiving",
        "min": [
          6,
          1,
          22
        ],
        "max": [
          17,
          5,
          31
        ]
      },
      {
        "id": "ledger",
        "min": [
          18,
          1,
          22
        ],
        "max": [
          31,
          5,
          31
        ]
      },
      {
        "id": "quay",
        "min": [
          32,
          1,
          22
        ],
        "max": [
          42,
          5,
          31
        ]
      },
      {
        "id": "charts",
        "min": [
          9,
          1,
          9
        ],
        "max": [
          23,
          5,
          21
        ]
      },
      {
        "id": "north-bridge",
        "min": [
          33,
          1,
          9
        ],
        "max": [
          42,
          5,
          21
        ]
      },
      {
        "id": "inspection",
        "min": [
          15,
          1,
          32
        ],
        "max": [
          29,
          5,
          45
        ]
      },
      {
        "id": "archive",
        "min": [
          43,
          1,
          11
        ],
        "max": [
          57,
          5,
          26
        ]
      },
      {
        "id": "east-supply",
        "min": [
          43,
          1,
          28
        ],
        "max": [
          55,
          5,
          36
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "receiving",
        "at": [
          5,
          1,
          26
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "receiving",
        "to": "ledger",
        "at": [
          17,
          1,
          26
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "ledger",
        "to": "quay",
        "at": [
          31,
          1,
          26
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "receiving",
        "to": "charts",
        "at": [
          15,
          1,
          21
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "quay",
        "to": "north-bridge",
        "at": [
          37,
          1,
          21
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "ledger",
        "to": "inspection",
        "at": [
          24,
          1,
          31
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "north-bridge",
        "to": "archive",
        "at": [
          42,
          1,
          15
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "quay",
        "to": "east-supply",
        "at": [
          42,
          1,
          29
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        5,
        23,
        "west"
      ],
      [
        5,
        29,
        "west"
      ],
      [
        10,
        31,
        "south"
      ],
      [
        32,
        31,
        "south"
      ],
      [
        38,
        31,
        "south"
      ],
      [
        8,
        12,
        "west"
      ],
      [
        8,
        17,
        "west"
      ],
      [
        12,
        8,
        "north"
      ],
      [
        20,
        8,
        "north"
      ],
      [
        23,
        13,
        "east"
      ],
      [
        32,
        11,
        "west"
      ],
      [
        32,
        17,
        "west"
      ],
      [
        35,
        8,
        "north"
      ],
      [
        40,
        8,
        "north"
      ],
      [
        14,
        37,
        "west"
      ],
      [
        14,
        42,
        "west"
      ],
      [
        20,
        45,
        "south"
      ],
      [
        26,
        45,
        "south"
      ],
      [
        29,
        39,
        "east"
      ],
      [
        47,
        10,
        "north"
      ],
      [
        54,
        10,
        "north"
      ],
      [
        57,
        15,
        "east"
      ],
      [
        57,
        22,
        "east"
      ],
      [
        55,
        31,
        "east"
      ],
      [
        49,
        36,
        "south"
      ],
      [
        43,
        34,
        "west"
      ]
    ],
    "posts": [
      [
        9,
        24
      ],
      [
        13,
        28
      ],
      [
        20,
        24
      ],
      [
        28,
        28
      ],
      [
        35,
        24
      ],
      [
        39,
        28
      ],
      [
        11,
        11
      ],
      [
        19,
        11
      ],
      [
        11,
        17
      ],
      [
        20,
        17
      ],
      [
        35,
        12
      ],
      [
        39,
        17
      ],
      [
        17,
        35
      ],
      [
        26,
        36
      ],
      [
        18,
        42
      ],
      [
        26,
        42
      ],
      [
        46,
        13
      ],
      [
        53,
        13
      ],
      [
        46,
        22
      ],
      [
        53,
        22
      ],
      [
        46,
        30
      ],
      [
        52,
        33
      ]
    ],
    "fixtures": [
      [
        10,
        26,
        "receiving-bench",
        "pack4:059"
      ],
      [
        24,
        26,
        "ledger-table",
        "pack4:058"
      ],
      [
        37,
        26,
        "quay-table",
        "pack4:058"
      ],
      [
        15,
        14,
        "chart-rack",
        "pack4:057"
      ],
      [
        37,
        15,
        "bridge-rack",
        "pack4:057"
      ],
      [
        22,
        39,
        "inspection-table",
        "pack4:058"
      ],
      [
        50,
        18,
        "archive-rack",
        "pack4:057"
      ],
      [
        49,
        32,
        "supply-rack",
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
export function getHearthsSession40Services(){return specs.map(build);}

// HB3 S36 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
  {
    "category": "fishing-lodge",
    "biome": "enchanted-forest",
    "size": "small",
    "index": 3,
    "title": "Fernfin Forked Net Lodge",
    "w": 43,
    "h": 21,
    "d": 39,
    "program": "north-south receiving spine, offset western net repair chamber, eastern tackle store and broad southern sorting gallery; inert fishery",
    "wings": [
      {
        "r": [
          16,
          3,
          28,
          28
        ],
        "y": 10
      },
      {
        "r": [
          4,
          9,
          15,
          22
        ],
        "y": 8
      },
      {
        "r": [
          29,
          16,
          38,
          27
        ],
        "y": 12
      },
      {
        "r": [
          10,
          29,
          31,
          34
        ],
        "y": 9
      }
    ],
    "walls": [
      [
        "z",
        13,
        17,
        27,
        [
          22
        ]
      ],
      [
        "x",
        16,
        10,
        21,
        [
          18
        ]
      ],
      [
        "x",
        28,
        17,
        26,
        [
          21
        ]
      ],
      [
        "z",
        28,
        17,
        27,
        [
          23
        ]
      ]
    ],
    "rooms": [
      {
        "id": "receiving",
        "min": [
          17,
          1,
          4
        ],
        "max": [
          28,
          5,
          13
        ]
      },
      {
        "id": "dispatch",
        "min": [
          17,
          1,
          14
        ],
        "max": [
          28,
          5,
          28
        ]
      },
      {
        "id": "net-repair",
        "min": [
          5,
          1,
          10
        ],
        "max": [
          16,
          5,
          22
        ]
      },
      {
        "id": "tackle",
        "min": [
          29,
          1,
          17
        ],
        "max": [
          38,
          5,
          27
        ]
      },
      {
        "id": "sorting",
        "min": [
          11,
          1,
          29
        ],
        "max": [
          31,
          5,
          34
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "receiving",
        "at": [
          22,
          1,
          3
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "receiving",
        "to": "dispatch",
        "at": [
          22,
          1,
          13
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "dispatch",
        "to": "net-repair",
        "at": [
          16,
          1,
          18
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "dispatch",
        "to": "tackle",
        "at": [
          28,
          1,
          21
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "dispatch",
        "to": "sorting",
        "at": [
          23,
          1,
          28
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        19,
        3,
        "north"
      ],
      [
        25,
        3,
        "north"
      ],
      [
        16,
        6,
        "west"
      ],
      [
        28,
        8,
        "east"
      ],
      [
        4,
        12,
        "west"
      ],
      [
        4,
        19,
        "west"
      ],
      [
        8,
        9,
        "north"
      ],
      [
        12,
        22,
        "south"
      ],
      [
        16,
        25,
        "west"
      ],
      [
        33,
        16,
        "north"
      ],
      [
        38,
        20,
        "east"
      ],
      [
        38,
        25,
        "east"
      ],
      [
        34,
        27,
        "south"
      ],
      [
        10,
        31,
        "west"
      ],
      [
        15,
        34,
        "south"
      ],
      [
        26,
        34,
        "south"
      ],
      [
        31,
        32,
        "east"
      ]
    ],
    "posts": [
      [
        19,
        7
      ],
      [
        25,
        10
      ],
      [
        19,
        17
      ],
      [
        25,
        24
      ],
      [
        7,
        12
      ],
      [
        12,
        19
      ],
      [
        32,
        19
      ],
      [
        35,
        25
      ],
      [
        14,
        31
      ],
      [
        28,
        32
      ]
    ],
    "fixtures": [
      [
        22,
        8,
        "receiving-bench",
        "pack4:059"
      ],
      [
        22,
        20,
        "dispatch-table",
        "pack4:058"
      ],
      [
        10,
        16,
        "net-table",
        "pack4:058"
      ],
      [
        34,
        22,
        "tackle-rack",
        "pack4:057"
      ],
      [
        21,
        31,
        "sorting-table",
        "pack4:058"
      ]
    ]
  },
  {
    "category": "harbor-office",
    "biome": "snow",
    "size": "small",
    "index": 4,
    "title": "Frostquay Bent Chart Office",
    "w": 42,
    "h": 21,
    "d": 38,
    "program": "east-west intake gallery with northern offset chart room, southwest records wing and eastern inspection alcove; inert harbor office",
    "wings": [
      {
        "r": [
          4,
          15,
          29,
          26
        ],
        "y": 10
      },
      {
        "r": [
          17,
          4,
          30,
          14
        ],
        "y": 12
      },
      {
        "r": [
          6,
          27,
          18,
          33
        ],
        "y": 8
      },
      {
        "r": [
          30,
          18,
          36,
          25
        ],
        "y": 9
      }
    ],
    "walls": [
      [
        "x",
        15,
        16,
        25,
        [
          20
        ]
      ],
      [
        "z",
        15,
        18,
        27,
        [
          23
        ]
      ],
      [
        "z",
        26,
        8,
        14,
        [
          11
        ]
      ],
      [
        "x",
        29,
        19,
        24,
        [
          22
        ]
      ]
    ],
    "rooms": [
      {
        "id": "intake",
        "min": [
          5,
          1,
          16
        ],
        "max": [
          15,
          5,
          26
        ]
      },
      {
        "id": "ledger",
        "min": [
          16,
          1,
          16
        ],
        "max": [
          29,
          5,
          26
        ]
      },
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
          15
        ]
      },
      {
        "id": "records",
        "min": [
          7,
          1,
          27
        ],
        "max": [
          18,
          5,
          33
        ]
      },
      {
        "id": "inspection",
        "min": [
          30,
          1,
          19
        ],
        "max": [
          36,
          5,
          25
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "intake",
        "at": [
          4,
          1,
          20
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "ledger",
        "at": [
          15,
          1,
          20
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "ledger",
        "to": "charts",
        "at": [
          23,
          1,
          15
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "records",
        "at": [
          11,
          1,
          26
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "ledger",
        "to": "inspection",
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
        17,
        "west"
      ],
      [
        4,
        24,
        "west"
      ],
      [
        8,
        15,
        "north"
      ],
      [
        14,
        15,
        "north"
      ],
      [
        20,
        26,
        "south"
      ],
      [
        26,
        26,
        "south"
      ],
      [
        17,
        8,
        "west"
      ],
      [
        21,
        4,
        "north"
      ],
      [
        27,
        4,
        "north"
      ],
      [
        30,
        9,
        "east"
      ],
      [
        6,
        30,
        "west"
      ],
      [
        10,
        33,
        "south"
      ],
      [
        16,
        33,
        "south"
      ],
      [
        18,
        30,
        "east"
      ],
      [
        33,
        18,
        "north"
      ],
      [
        36,
        21,
        "east"
      ],
      [
        33,
        25,
        "south"
      ]
    ],
    "posts": [
      [
        7,
        18
      ],
      [
        12,
        23
      ],
      [
        19,
        18
      ],
      [
        26,
        23
      ],
      [
        20,
        8
      ],
      [
        27,
        10
      ],
      [
        9,
        29
      ],
      [
        15,
        31
      ],
      [
        33,
        20
      ]
    ],
    "fixtures": [
      [
        10,
        20,
        "intake-bench",
        "pack4:059"
      ],
      [
        22,
        21,
        "ledger-table",
        "pack4:058"
      ],
      [
        24,
        9,
        "chart-table",
        "pack4:058"
      ],
      [
        12,
        30,
        "records-rack",
        "pack4:057"
      ],
      [
        33,
        23,
        "inspection-table",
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
export function getHearthsSession36Services(){return specs.map(build);}

// HB3 S42 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
  {
    "category": "farm-barn",
    "biome": "mountain",
    "size": "large",
    "index": 4,
    "title": "Highbarley Five-Terrace Granary",
    "w": 84,
    "h": 36,
    "d": 72,
    "program": "Wide central threshing spine, staggered west and east grain chambers, north intake and two southern storage courts; inert agricultural service",
    "wings": [
      {
        "r": [
          32,
          6,
          47,
          56
        ],
        "y": 16
      },
      {
        "r": [
          5,
          12,
          31,
          28
        ],
        "y": 12
      },
      {
        "r": [
          48,
          19,
          76,
          34
        ],
        "y": 21
      },
      {
        "r": [
          12,
          36,
          31,
          51
        ],
        "y": 13
      },
      {
        "r": [
          48,
          42,
          68,
          55
        ],
        "y": 15
      },
      {
        "r": [
          22,
          57,
          58,
          66
        ],
        "y": 10
      }
    ],
    "walls": [
      [
        "z",
        21,
        33,
        46,
        [
          39
        ]
      ],
      [
        "z",
        37,
        33,
        46,
        [
          39
        ]
      ],
      [
        "x",
        32,
        13,
        27,
        [
          18
        ]
      ],
      [
        "x",
        47,
        22,
        33,
        [
          28
        ]
      ],
      [
        "x",
        32,
        39,
        50,
        [
          44
        ]
      ],
      [
        "x",
        47,
        43,
        54,
        [
          49
        ]
      ],
      [
        "z",
        56,
        33,
        46,
        [
          39
        ]
      ]
    ],
    "rooms": [
      {
        "id": "intake",
        "min": [
          33,
          1,
          7
        ],
        "max": [
          47,
          5,
          21
        ]
      },
      {
        "id": "threshing",
        "min": [
          33,
          1,
          22
        ],
        "max": [
          47,
          5,
          37
        ]
      },
      {
        "id": "sorting",
        "min": [
          33,
          1,
          38
        ],
        "max": [
          47,
          5,
          56
        ]
      },
      {
        "id": "west-grain",
        "min": [
          6,
          1,
          13
        ],
        "max": [
          32,
          5,
          28
        ]
      },
      {
        "id": "east-grain",
        "min": [
          48,
          1,
          20
        ],
        "max": [
          76,
          5,
          34
        ]
      },
      {
        "id": "west-feed",
        "min": [
          13,
          1,
          37
        ],
        "max": [
          32,
          5,
          51
        ]
      },
      {
        "id": "east-feed",
        "min": [
          48,
          1,
          43
        ],
        "max": [
          68,
          5,
          55
        ]
      },
      {
        "id": "dispatch",
        "min": [
          23,
          1,
          57
        ],
        "max": [
          58,
          5,
          66
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "intake",
        "at": [
          39,
          1,
          6
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "threshing",
        "at": [
          39,
          1,
          21
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "threshing",
        "to": "sorting",
        "at": [
          39,
          1,
          37
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "west-grain",
        "at": [
          32,
          1,
          18
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "threshing",
        "to": "east-grain",
        "at": [
          47,
          1,
          28
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "sorting",
        "to": "west-feed",
        "at": [
          32,
          1,
          44
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "sorting",
        "to": "east-feed",
        "at": [
          47,
          1,
          49
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "sorting",
        "to": "dispatch",
        "at": [
          39,
          1,
          56
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        34,
        6,
        "north"
      ],
      [
        45,
        6,
        "north"
      ],
      [
        47,
        12,
        "east"
      ],
      [
        32,
        32,
        "west"
      ],
      [
        32,
        34,
        "west"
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
        22,
        12,
        "north"
      ],
      [
        12,
        28,
        "south"
      ],
      [
        22,
        28,
        "south"
      ],
      [
        54,
        19,
        "north"
      ],
      [
        65,
        19,
        "north"
      ],
      [
        76,
        23,
        "east"
      ],
      [
        76,
        30,
        "east"
      ],
      [
        55,
        34,
        "south"
      ],
      [
        68,
        34,
        "south"
      ],
      [
        12,
        40,
        "west"
      ],
      [
        12,
        48,
        "west"
      ],
      [
        20,
        36,
        "north"
      ],
      [
        20,
        51,
        "south"
      ],
      [
        54,
        42,
        "north"
      ],
      [
        62,
        42,
        "north"
      ],
      [
        68,
        46,
        "east"
      ],
      [
        68,
        52,
        "east"
      ],
      [
        57,
        55,
        "south"
      ],
      [
        22,
        61,
        "west"
      ],
      [
        30,
        66,
        "south"
      ],
      [
        46,
        66,
        "south"
      ],
      [
        58,
        61,
        "east"
      ]
    ],
    "posts": [
      [
        35,
        10
      ],
      [
        44,
        15
      ],
      [
        36,
        25
      ],
      [
        43,
        32
      ],
      [
        36,
        42
      ],
      [
        44,
        52
      ],
      [
        10,
        16
      ],
      [
        20,
        16
      ],
      [
        27,
        22
      ],
      [
        10,
        25
      ],
      [
        20,
        25
      ],
      [
        51,
        23
      ],
      [
        61,
        23
      ],
      [
        71,
        23
      ],
      [
        52,
        30
      ],
      [
        62,
        30
      ],
      [
        72,
        30
      ],
      [
        16,
        40
      ],
      [
        25,
        40
      ],
      [
        16,
        47
      ],
      [
        25,
        47
      ],
      [
        52,
        46
      ],
      [
        63,
        46
      ],
      [
        52,
        52
      ],
      [
        63,
        52
      ],
      [
        26,
        60
      ],
      [
        34,
        63
      ],
      [
        44,
        60
      ],
      [
        54,
        63
      ]
    ],
    "fixtures": [
      [
        39,
        13,
        "intake-bench",
        "pack4:059"
      ],
      [
        39,
        28,
        "thresh-table",
        "pack4:058"
      ],
      [
        39,
        46,
        "sort-table",
        "pack4:058"
      ],
      [
        17,
        20,
        "grain-rack",
        "pack4:057"
      ],
      [
        61,
        27,
        "grain-rack-east",
        "pack4:057"
      ],
      [
        22,
        44,
        "feed-rack",
        "pack4:057"
      ],
      [
        58,
        49,
        "feed-rack-east",
        "pack4:057"
      ],
      [
        39,
        62,
        "dispatch-table",
        "pack4:058"
      ]
    ]
  },
  {
    "category": "stable",
    "biome": "enchanted-forest",
    "size": "large",
    "index": 1,
    "title": "Elderrein Ringwood Stable",
    "w": 85,
    "h": 37,
    "d": 77,
    "program": "Asymmetric loop around open root court with north and south galleries linked by two long stall wings and a high northeast feed loft; inert animal service",
    "wings": [
      {
        "r": [
          14,
          9,
          66,
          20
        ],
        "y": 13
      },
      {
        "r": [
          14,
          21,
          26,
          57
        ],
        "y": 17
      },
      {
        "r": [
          54,
          21,
          66,
          57
        ],
        "y": 22
      },
      {
        "r": [
          14,
          58,
          66,
          69
        ],
        "y": 12
      },
      {
        "r": [
          5,
          28,
          13,
          46
        ],
        "y": 10
      },
      {
        "r": [
          67,
          25,
          79,
          39
        ],
        "y": 27
      },
      {
        "r": [
          67,
          45,
          76,
          57
        ],
        "y": 15
      },
      {
        "r": [
          30,
          3,
          45,
          8
        ],
        "y": 9
      }
    ],
    "walls": [
      [
        "x",
        33,
        10,
        19,
        [
          15
        ]
      ],
      [
        "x",
        49,
        10,
        19,
        [
          15
        ]
      ],
      [
        "z",
        20,
        15,
        25,
        [
          20
        ]
      ],
      [
        "z",
        20,
        55,
        65,
        [
          60
        ]
      ],
      [
        "z",
        57,
        15,
        25,
        [
          20
        ]
      ],
      [
        "z",
        57,
        55,
        65,
        [
          60
        ]
      ],
      [
        "x",
        40,
        59,
        68,
        [
          63
        ]
      ],
      [
        "x",
        14,
        29,
        45,
        [
          37
        ]
      ],
      [
        "x",
        66,
        26,
        38,
        [
          32
        ]
      ],
      [
        "x",
        66,
        46,
        56,
        [
          51
        ]
      ],
      [
        "z",
        9,
        34,
        44,
        [
          39
        ]
      ]
    ],
    "rooms": [
      {
        "id": "northwest",
        "min": [
          15,
          1,
          10
        ],
        "max": [
          33,
          5,
          20
        ]
      },
      {
        "id": "intake",
        "min": [
          34,
          1,
          10
        ],
        "max": [
          49,
          5,
          20
        ]
      },
      {
        "id": "northeast",
        "min": [
          50,
          1,
          10
        ],
        "max": [
          66,
          5,
          20
        ]
      },
      {
        "id": "west-stalls",
        "min": [
          15,
          1,
          21
        ],
        "max": [
          26,
          5,
          57
        ]
      },
      {
        "id": "east-stalls",
        "min": [
          55,
          1,
          21
        ],
        "max": [
          66,
          5,
          57
        ]
      },
      {
        "id": "southwest",
        "min": [
          15,
          1,
          58
        ],
        "max": [
          40,
          5,
          69
        ]
      },
      {
        "id": "southeast",
        "min": [
          41,
          1,
          58
        ],
        "max": [
          66,
          5,
          69
        ]
      },
      {
        "id": "tack",
        "min": [
          6,
          1,
          29
        ],
        "max": [
          14,
          5,
          46
        ]
      },
      {
        "id": "feed-loft",
        "min": [
          67,
          1,
          26
        ],
        "max": [
          79,
          5,
          39
        ]
      },
      {
        "id": "grooming",
        "min": [
          67,
          1,
          46
        ],
        "max": [
          76,
          5,
          57
        ]
      },
      {
        "id": "entry",
        "min": [
          31,
          1,
          4
        ],
        "max": [
          45,
          5,
          9
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "entry",
        "at": [
          39,
          1,
          3
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "entry",
        "to": "intake",
        "at": [
          39,
          1,
          9
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "northwest",
        "at": [
          33,
          1,
          15
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "northeast",
        "at": [
          49,
          1,
          15
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "northwest",
        "to": "west-stalls",
        "at": [
          20,
          1,
          20
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "northeast",
        "to": "east-stalls",
        "at": [
          60,
          1,
          20
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-stalls",
        "to": "southwest",
        "at": [
          20,
          1,
          57
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "east-stalls",
        "to": "southeast",
        "at": [
          60,
          1,
          57
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "southwest",
        "to": "southeast",
        "at": [
          40,
          1,
          63
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-stalls",
        "to": "tack",
        "at": [
          14,
          1,
          37
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "east-stalls",
        "to": "feed-loft",
        "at": [
          66,
          1,
          32
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "east-stalls",
        "to": "grooming",
        "at": [
          66,
          1,
          51
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        16,
        9,
        "north"
      ],
      [
        26,
        9,
        "north"
      ],
      [
        51,
        9,
        "north"
      ],
      [
        63,
        9,
        "north"
      ],
      [
        14,
        13,
        "west"
      ],
      [
        66,
        14,
        "east"
      ],
      [
        36,
        20,
        "south"
      ],
      [
        43,
        20,
        "south"
      ],
      [
        26,
        28,
        "east"
      ],
      [
        26,
        42,
        "east"
      ],
      [
        26,
        51,
        "east"
      ],
      [
        54,
        29,
        "west"
      ],
      [
        54,
        42,
        "west"
      ],
      [
        54,
        51,
        "west"
      ],
      [
        14,
        24,
        "west"
      ],
      [
        14,
        52,
        "west"
      ],
      [
        5,
        33,
        "west"
      ],
      [
        5,
        42,
        "west"
      ],
      [
        9,
        28,
        "north"
      ],
      [
        9,
        46,
        "south"
      ],
      [
        72,
        25,
        "north"
      ],
      [
        79,
        30,
        "east"
      ],
      [
        79,
        36,
        "east"
      ],
      [
        72,
        39,
        "south"
      ],
      [
        76,
        49,
        "east"
      ],
      [
        76,
        55,
        "east"
      ],
      [
        70,
        45,
        "north"
      ],
      [
        70,
        57,
        "south"
      ],
      [
        17,
        69,
        "south"
      ],
      [
        29,
        69,
        "south"
      ],
      [
        45,
        69,
        "south"
      ],
      [
        60,
        69,
        "south"
      ],
      [
        35,
        58,
        "north"
      ],
      [
        46,
        58,
        "north"
      ],
      [
        30,
        5,
        "west"
      ],
      [
        45,
        5,
        "east"
      ]
    ],
    "posts": [
      [
        18,
        13
      ],
      [
        27,
        16
      ],
      [
        36,
        13
      ],
      [
        45,
        16
      ],
      [
        53,
        13
      ],
      [
        63,
        16
      ],
      [
        17,
        25
      ],
      [
        23,
        31
      ],
      [
        17,
        42
      ],
      [
        23,
        48
      ],
      [
        17,
        54
      ],
      [
        57,
        25
      ],
      [
        63,
        29
      ],
      [
        57,
        38
      ],
      [
        63,
        43
      ],
      [
        57,
        49
      ],
      [
        63,
        55
      ],
      [
        18,
        61
      ],
      [
        27,
        65
      ],
      [
        35,
        61
      ],
      [
        44,
        65
      ],
      [
        52,
        61
      ],
      [
        63,
        65
      ],
      [
        8,
        32
      ],
      [
        10,
        42
      ],
      [
        70,
        28
      ],
      [
        75,
        35
      ],
      [
        70,
        49
      ],
      [
        73,
        54
      ],
      [
        34,
        6
      ],
      [
        43,
        6
      ],
      [
        66,
        57
      ]
    ],
    "fixtures": [
      [
        39,
        14,
        "intake-table",
        "pack4:058"
      ],
      [
        24,
        15,
        "northwest-bench",
        "pack4:059"
      ],
      [
        57,
        15,
        "northeast-bench",
        "pack4:059"
      ],
      [
        20,
        34,
        "west-stall-rack",
        "pack4:057"
      ],
      [
        60,
        40,
        "east-stall-rack",
        "pack4:057"
      ],
      [
        31,
        63,
        "southwest-table",
        "pack4:058"
      ],
      [
        49,
        63,
        "southeast-table",
        "pack4:058"
      ],
      [
        9,
        37,
        "tack-rack",
        "pack4:057"
      ],
      [
        73,
        32,
        "feed-rack",
        "pack4:057"
      ],
      [
        71,
        51,
        "groom-rack",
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
export function getHearthsSession42Services(){return specs.map(build);}

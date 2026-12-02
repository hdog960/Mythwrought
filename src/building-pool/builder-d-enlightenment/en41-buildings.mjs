// EN41 independently coordinate-authored D-owned originals. Compiler retained from EN40; no world placement.
const SPECS=[
  {
    "category": "pet-shop",
    "biome": "temperate",
    "size": "medium",
    "variation": 3,
    "title": "Willowpaw Six-Lodge Companion Exchange",
    "extents": {
      "x": 73,
      "y": 10,
      "z": 72
    },
    "parts": [
      [
        8,
        7,
        29,
        24
      ],
      [
        29,
        14,
        47,
        28
      ],
      [
        47,
        9,
        65,
        35
      ],
      [
        34,
        28,
        47,
        43
      ],
      [
        14,
        36,
        34,
        52
      ],
      [
        24,
        52,
        54,
        64
      ]
    ],
    "partitions": [
      [
        "x",
        29,
        14,
        24,
        [
          18,
          19
        ]
      ],
      [
        "x",
        47,
        14,
        35,
        [
          20,
          21
        ]
      ],
      [
        "z",
        28,
        34,
        47,
        [
          39,
          40
        ]
      ],
      [
        "x",
        34,
        36,
        43,
        [
          39,
          40
        ]
      ],
      [
        "z",
        52,
        24,
        34,
        [
          28,
          29
        ]
      ]
    ],
    "entry": [
      [
        17,
        7
      ],
      [
        18,
        7
      ]
    ],
    "posts": [
      [
        12,
        12
      ],
      [
        24,
        18
      ],
      [
        33,
        19
      ],
      [
        42,
        23
      ],
      [
        52,
        14
      ],
      [
        60,
        22
      ],
      [
        57,
        31
      ],
      [
        38,
        33
      ],
      [
        43,
        39
      ],
      [
        19,
        41
      ],
      [
        29,
        46
      ],
      [
        19,
        48
      ],
      [
        28,
        57
      ],
      [
        39,
        56
      ],
      [
        48,
        59
      ],
      [
        49,
        55
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        10,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        27,
        9,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        31,
        16,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        44,
        16,
        "supply-display",
        "pack5:087"
      ],
      [
        49,
        11,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        63,
        11,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        63,
        33,
        "storage",
        "pack4:057"
      ],
      [
        36,
        30,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        45,
        41,
        "storage",
        "pack4:057"
      ],
      [
        16,
        38,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        16,
        50,
        "storage",
        "pack4:057"
      ],
      [
        26,
        62,
        "storage",
        "pack4:057"
      ],
      [
        52,
        62,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        18,
        13,
        "unlit-lantern"
      ],
      [
        38,
        20,
        "unlit-lantern"
      ],
      [
        55,
        23,
        "unlit-lantern"
      ],
      [
        40,
        34,
        "unlit-lantern"
      ],
      [
        24,
        44,
        "unlit-lantern"
      ],
      [
        40,
        60,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northwest intake lodge",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 9,
          "z0": 8,
          "x1": 28,
          "z1": 23
        },
        "target": [
          19,
          15
        ]
      },
      {
        "name": "Offset companion passage",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 30,
          "z0": 15,
          "x1": 46,
          "z1": 27
        },
        "target": [
          38,
          21
        ]
      },
      {
        "name": "Tall eastern animal-supply lodge",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 48,
          "z0": 10,
          "x1": 64,
          "z1": 34
        },
        "target": [
          55,
          27
        ]
      },
      {
        "name": "Inward quiet display lodge",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 35,
          "z0": 29,
          "x1": 46,
          "z1": 42
        },
        "target": [
          41,
          36
        ]
      },
      {
        "name": "West feed reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 15,
          "z0": 37,
          "x1": 33,
          "z1": 51
        },
        "target": [
          24,
          45
        ]
      },
      {
        "name": "Long southern stock lodge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 25,
          "z0": 53,
          "x1": 53,
          "z1": 63
        },
        "target": [
          40,
          58
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "entry"
      ],
      [
        "sales-floor",
        "empty-animal-display",
        "east pair"
      ],
      [
        "empty-animal-display",
        "storage",
        "south-west pair"
      ]
    ],
    "signature": "An offset six-lodge companion supply exchange folds from a northwest intake toward a tall eastern wing and a long southern reserve, leaving two unequal unbuilt courts.",
    "windows": [
      [
        8,
        10
      ],
      [
        8,
        16
      ],
      [
        8,
        22
      ],
      [
        11,
        7
      ],
      [
        12,
        24
      ],
      [
        18,
        24
      ],
      [
        23,
        7
      ],
      [
        24,
        24
      ],
      [
        29,
        13
      ],
      [
        29,
        25
      ],
      [
        32,
        28
      ],
      [
        34,
        14
      ],
      [
        40,
        14
      ],
      [
        46,
        14
      ],
      [
        47,
        13
      ],
      [
        49,
        35
      ],
      [
        51,
        9
      ],
      [
        55,
        35
      ],
      [
        57,
        9
      ],
      [
        61,
        35
      ],
      [
        63,
        9
      ],
      [
        65,
        13
      ],
      [
        65,
        19
      ],
      [
        65,
        25
      ],
      [
        65,
        31
      ],
      [
        34,
        32
      ],
      [
        35,
        43
      ],
      [
        41,
        43
      ],
      [
        47,
        37
      ],
      [
        14,
        40
      ],
      [
        14,
        46
      ],
      [
        18,
        36
      ],
      [
        20,
        52
      ],
      [
        24,
        36
      ],
      [
        30,
        36
      ],
      [
        34,
        44
      ],
      [
        34,
        50
      ],
      [
        24,
        54
      ],
      [
        24,
        60
      ],
      [
        26,
        64
      ],
      [
        32,
        64
      ],
      [
        38,
        52
      ],
      [
        38,
        64
      ],
      [
        44,
        52
      ],
      [
        44,
        64
      ],
      [
        50,
        52
      ],
      [
        50,
        64
      ],
      [
        54,
        54
      ],
      [
        54,
        60
      ]
    ]
  },
  {
    "category": "magic-shop",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 4,
    "title": "Thornveil Ringwood Relic Exchange",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 70
    },
    "parts": [
      [
        29,
        5,
        45,
        23
      ],
      [
        8,
        17,
        29,
        31
      ],
      [
        8,
        31,
        23,
        54
      ],
      [
        23,
        42,
        42,
        54
      ],
      [
        42,
        44,
        64,
        62
      ],
      [
        51,
        29,
        62,
        44
      ],
      [
        45,
        15,
        62,
        29
      ]
    ],
    "partitions": [
      [
        "x",
        29,
        17,
        23,
        [
          19,
          20
        ]
      ],
      [
        "z",
        31,
        8,
        23,
        [
          14,
          15
        ]
      ],
      [
        "x",
        23,
        42,
        54,
        [
          48,
          49
        ]
      ],
      [
        "x",
        42,
        44,
        54,
        [
          48,
          49
        ]
      ],
      [
        "z",
        44,
        51,
        62,
        [
          56,
          57
        ]
      ],
      [
        "z",
        29,
        51,
        62,
        [
          56,
          57
        ]
      ],
      [
        "x",
        45,
        15,
        23,
        [
          19,
          20
        ]
      ]
    ],
    "entry": [
      [
        36,
        5
      ],
      [
        37,
        5
      ]
    ],
    "posts": [
      [
        33,
        10
      ],
      [
        41,
        14
      ],
      [
        13,
        21
      ],
      [
        24,
        26
      ],
      [
        12,
        36
      ],
      [
        19,
        46
      ],
      [
        14,
        50
      ],
      [
        28,
        46
      ],
      [
        37,
        50
      ],
      [
        46,
        49
      ],
      [
        53,
        52
      ],
      [
        60,
        57
      ],
      [
        47,
        57
      ],
      [
        55,
        34
      ],
      [
        58,
        39
      ],
      [
        49,
        19
      ],
      [
        58,
        23
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        31,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        43,
        7,
        "arcane-display",
        "pack5:087"
      ],
      [
        10,
        19,
        "arcane-display",
        "pack5:087"
      ],
      [
        27,
        29,
        "arcane-display",
        "pack5:087"
      ],
      [
        10,
        33,
        "arcane-display",
        "pack5:087"
      ],
      [
        10,
        52,
        "storage",
        "pack4:057"
      ],
      [
        25,
        44,
        "arcane-display",
        "pack5:087"
      ],
      [
        39,
        52,
        "storage",
        "pack4:057"
      ],
      [
        44,
        46,
        "arcane-display",
        "pack5:087"
      ],
      [
        44,
        60,
        "storage",
        "pack4:057"
      ],
      [
        62,
        60,
        "storage",
        "pack4:057"
      ],
      [
        53,
        31,
        "arcane-display",
        "pack5:087"
      ],
      [
        60,
        42,
        "storage",
        "pack4:057"
      ],
      [
        47,
        17,
        "arcane-display",
        "pack5:087"
      ],
      [
        60,
        17,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        36,
        13,
        "unlit-lantern"
      ],
      [
        19,
        24,
        "unlit-lantern"
      ],
      [
        15,
        43,
        "unlit-lantern"
      ],
      [
        32,
        49,
        "unlit-lantern"
      ],
      [
        52,
        56,
        "unlit-lantern"
      ],
      [
        56,
        37,
        "unlit-lantern"
      ],
      [
        53,
        22,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North rune intake",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 30,
          "z0": 6,
          "x1": 44,
          "z1": 22
        },
        "target": [
          37,
          15
        ]
      },
      {
        "name": "West bent gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 9,
          "z0": 18,
          "x1": 28,
          "z1": 30
        },
        "target": [
          20,
          24
        ]
      },
      {
        "name": "Westwood relic lodge",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 9,
          "z0": 32,
          "x1": 22,
          "z1": 53
        },
        "target": [
          16,
          44
        ]
      },
      {
        "name": "Southern archive bridge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 24,
          "z0": 43,
          "x1": 41,
          "z1": 53
        },
        "target": [
          31,
          48
        ]
      },
      {
        "name": "Southeast vault court",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 43,
          "z0": 45,
          "x1": 63,
          "z1": 61
        },
        "target": [
          54,
          55
        ]
      },
      {
        "name": "Eastern narrow display passage",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 52,
          "z0": 30,
          "x1": 61,
          "z1": 43
        },
        "target": [
          56,
          36
        ]
      },
      {
        "name": "Northeast crystal lodge",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 46,
          "z0": 16,
          "x1": 61,
          "z1": 28
        },
        "target": [
          54,
          23
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "entry"
      ],
      [
        "sales-floor",
        "arcane-display",
        "two branches"
      ],
      [
        "arcane-display",
        "storage",
        "southern ring"
      ],
      [
        "storage",
        "arcane-display",
        "east return"
      ]
    ],
    "signature": "Seven unequal roofed lodges loop around an untouched central woodland court, with two north-side routes to the eastern passage and a long southern vault.",
    "windows": [
      [
        29,
        7
      ],
      [
        29,
        13
      ],
      [
        31,
        5
      ],
      [
        31,
        23
      ],
      [
        37,
        23
      ],
      [
        43,
        5
      ],
      [
        43,
        23
      ],
      [
        45,
        9
      ],
      [
        8,
        22
      ],
      [
        8,
        28
      ],
      [
        13,
        17
      ],
      [
        19,
        17
      ],
      [
        25,
        17
      ],
      [
        29,
        25
      ],
      [
        8,
        34
      ],
      [
        8,
        40
      ],
      [
        8,
        46
      ],
      [
        8,
        52
      ],
      [
        12,
        54
      ],
      [
        18,
        54
      ],
      [
        23,
        37
      ],
      [
        24,
        42
      ],
      [
        24,
        54
      ],
      [
        30,
        42
      ],
      [
        30,
        54
      ],
      [
        36,
        42
      ],
      [
        36,
        54
      ],
      [
        42,
        60
      ],
      [
        46,
        44
      ],
      [
        46,
        62
      ],
      [
        52,
        62
      ],
      [
        58,
        62
      ],
      [
        64,
        50
      ],
      [
        64,
        56
      ],
      [
        51,
        33
      ],
      [
        51,
        39
      ],
      [
        62,
        34
      ],
      [
        62,
        40
      ],
      [
        45,
        27
      ],
      [
        49,
        29
      ],
      [
        51,
        15
      ],
      [
        57,
        15
      ],
      [
        62,
        16
      ],
      [
        62,
        22
      ],
      [
        62,
        28
      ]
    ]
  }
];
const SCHEMA='mythwrought.building-pool.roadmap-2.v1';
const M={foundation:'pack1:002',floor:'pack2:013',wall:'pack2:013',window:'pack4:030',decor:'pack4:035',door:'pack2:020'};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),openings=[];
 const put=(x,y,z,kind,material,role)=>{const k=key(x,y,z);if(cells.has(k)||![x,y,z].every(Number.isInteger)||x<0||y<0||z<0||x>=s.extents.x||y>=s.extents.y||z>=s.extents.z)throw Error('invalid source cell '+k);cells.set(k,{x,y,z,kind,material,...(role?{role}:{})});};
 for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));
 const inside=(x,z)=>mask.has(xz(x,z));
 const roof=['snow','mountain'].includes(s.biome)?'pack3:025':'pack3:023';
 for(const k of mask){const [x,z]=k.split(',').map(Number);put(x,0,z,'foundation',M.foundation);put(x,1,z,'floor',M.floor);if(dirs.some(([dx,dz])=>!inside(x+dx,z+dz)))for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'exterior');put(x,6,z,'roof',M.floor,'full oak deck');put(x,7,z,'roof',roof,'deck-backed roof covering');}
 function door(x,z,type){if(!inside(x,z)||![2,3,4].every(y=>cells.get(key(x,y,z))?.kind==='wall'))throw Error('door not backed by wall '+xz(x,z));for(let y=2;y<=4;y++)cells.delete(key(x,y,z));openings.push({type,x,y:2,z,clearHeightCells:3,...(type==='entrance'?{doorSymbol:M.door,doorOpenState:'unverified'}:{})});}
 for(const [axis,n,a,b,gates] of s.partitions){for(let v=a;v<=b;v++){const x=axis==='x'?n:v,z=axis==='x'?v:n;if(!inside(x,z))continue;for(let y=2;y<=5;y++)if(!cells.has(key(x,y,z)))put(x,y,z,'wall',M.wall,'interior partition');}for(const v of gates)door(axis==='x'?n:v,axis==='x'?v:n,'internal-doorway');}
 for(const [x,z] of s.entry)door(x,z,'entrance');
 for(const [x,z] of s.windows){const k=key(x,3,z);if(cells.get(k)?.role!=='exterior')throw Error('window lacks exterior frame '+k);cells.set(k,{x,y:3,z,kind:'window',material:M.window});openings.push({type:'window',x,y:3,z,material:M.window});}
 for(const [x,z] of s.posts){if(!inside(x,z))throw Error('unsupported pier');for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'roof bearing pier');}
 for(const [a,b,c,d] of s.ridge)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){if(!inside(x,z))throw Error('ridge outside roof');put(x,7,z,'roof',roof,'supported roof ridge');}
 for(const [x,z,role,material] of s.fixtures)put(x,2,z,'fixture',material,role);
 for(const [x,z,role] of s.decor)put(x,2,z,'decor',M.decor,role);
 const voxels=[...cells.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
 const refs=[...new Set([...voxels.map(v=>v.material),M.door])].sort();
 return {schema:SCHEMA,id:['r2',s.category,s.biome,s.size,String(s.variation).padStart(2,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,variation:s.variation,title:s.title,extents:s.extents,status:'authored-candidate',isolated:true,worldPlaced:false,numericIdsAssigned:false,creatorApproval:false,worldRegistration:false,architecturalSignature:s.signature,roof:{form:'full oak deck with one layer of physical roof covering; interior span unqualified',biomeSpecific:true},rooms:s.rooms.map(({target,...room})=>room),routeTargets:s.rooms.map(({name,target:[x,z]})=>({name,x,z})),circulation:s.links.map(([from,to,via])=>({from,to,via})),features:s.rooms.flatMap(r=>r.uses),openings,voxels,sourceSupportAudits:s.posts.map(([x,z])=>({x,z,roofElevation:6})),unresolvedDependencies:refs.map(ref=>({ref,issue:'Original physical family variant, orientation, occupied offsets, collision, support, structural span, mounting, WebGL2 and integration are unqualified'}))};
}
export function getEn41Buildings(){return SPECS.map(build);}

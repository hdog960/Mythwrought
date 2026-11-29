// EN03 original theater plans; coordinate compiler reused from protected A source blob c50d106923eb2ed2f9bc715a0b521780af9ede8b, no A edits.
const SPECS=[
  {
    "category": "theater",
    "biome": "snow",
    "size": "small",
    "variation": 2,
    "title": "Frostbell Lanternstage Playhouse",
    "extents": {
      "x": 34,
      "y": 10,
      "z": 40
    },
    "parts": [
      [
        12,
        2,
        19,
        9
      ],
      [
        5,
        9,
        27,
        23
      ],
      [
        9,
        23,
        23,
        31
      ],
      [
        3,
        31,
        29,
        36
      ]
    ],
    "partitions": [
      [
        "z",
        9,
        12,
        19,
        [
          15,
          16
        ]
      ],
      [
        "z",
        23,
        9,
        23,
        [
          15,
          16
        ]
      ],
      [
        "z",
        31,
        9,
        23,
        [
          15,
          16
        ]
      ]
    ],
    "entry": [
      [
        15,
        2
      ],
      [
        16,
        2
      ]
    ],
    "windows": [
      [
        12,
        5
      ],
      [
        19,
        5
      ],
      [
        5,
        13
      ],
      [
        5,
        20
      ],
      [
        27,
        13
      ],
      [
        27,
        20
      ],
      [
        9,
        27
      ],
      [
        23,
        27
      ],
      [
        3,
        33
      ],
      [
        29,
        33
      ],
      [
        9,
        36
      ],
      [
        24,
        36
      ]
    ],
    "posts": [
      [
        13,
        6
      ],
      [
        18,
        6
      ],
      [
        8,
        12
      ],
      [
        24,
        19
      ],
      [
        12,
        27
      ],
      [
        21,
        28
      ],
      [
        7,
        34
      ],
      [
        26,
        34
      ]
    ],
    "ridge": [
      [
        15,
        4,
        15,
        8
      ],
      [
        7,
        16,
        25,
        16
      ],
      [
        16,
        25,
        16,
        29
      ],
      [
        6,
        33,
        27,
        33
      ]
    ],
    "fixtures": [
      [
        14,
        5,
        "ticket-table",
        "pack4:059"
      ],
      [
        9,
        14,
        "audience-bench",
        "pack4:058"
      ],
      [
        22,
        14,
        "audience-bench",
        "pack4:058"
      ],
      [
        12,
        25,
        "stage-prop-table",
        "pack4:059"
      ],
      [
        8,
        32,
        "backstage-storage",
        "pack4:057"
      ],
      [
        23,
        34,
        "costume-storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        17,
        7,
        "unlit-lantern"
      ],
      [
        20,
        18,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Snowlock ticket vestibule",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 13,
          "x1": 18,
          "z0": 3,
          "z1": 8
        },
        "target": [
          15,
          5
        ]
      },
      {
        "name": "Lantern audience hall",
        "uses": [
          "audience-area"
        ],
        "bounds": {
          "x0": 6,
          "x1": 26,
          "z0": 10,
          "z1": 22
        },
        "target": [
          16,
          17
        ]
      },
      {
        "name": "Enclosed storytelling stage",
        "uses": [
          "stage"
        ],
        "bounds": {
          "x0": 10,
          "x1": 22,
          "z0": 24,
          "z1": 30
        },
        "target": [
          16,
          27
        ]
      },
      {
        "name": "Wide costume and scenery wing",
        "uses": [
          "backstage"
        ],
        "bounds": {
          "x0": 4,
          "x1": 28,
          "z0": 32,
          "z1": 35
        },
        "target": [
          16,
          34
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "double vestibule opening"
      ],
      [
        "public-circulation",
        "audience-area",
        "double hall doorway"
      ],
      [
        "audience-area",
        "stage",
        "double stage doorway"
      ],
      [
        "stage",
        "backstage",
        "double scenery doorway"
      ]
    ],
    "signature": "Narrow snow vestibule opens to broad audience hall, recessed stage neck and transverse scenery wing; four separated covered rooms."
  },
  {
    "category": "theater",
    "biome": "desert",
    "size": "medium",
    "variation": 2,
    "title": "Saffroncourt Twin-Arc Festival Theater",
    "extents": {
      "x": 44,
      "y": 10,
      "z": 47
    },
    "parts": [
      [
        4,
        2,
        39,
        12
      ],
      [
        4,
        12,
        15,
        33
      ],
      [
        26,
        12,
        39,
        36
      ],
      [
        14,
        25,
        27,
        35
      ],
      [
        10,
        35,
        33,
        42
      ]
    ],
    "partitions": [
      [
        "z",
        12,
        4,
        15,
        [
          9,
          10
        ]
      ],
      [
        "z",
        12,
        26,
        39,
        [
          32,
          33
        ]
      ],
      [
        "x",
        15,
        25,
        33,
        [
          28,
          29
        ]
      ],
      [
        "x",
        26,
        25,
        35,
        [
          29,
          30
        ]
      ],
      [
        "z",
        35,
        14,
        27,
        [
          20,
          21
        ]
      ]
    ],
    "entry": [
      [
        20,
        2
      ],
      [
        21,
        2
      ]
    ],
    "windows": [
      [
        6,
        2
      ],
      [
        15,
        2
      ],
      [
        30,
        2
      ],
      [
        37,
        2
      ],
      [
        4,
        18
      ],
      [
        4,
        27
      ],
      [
        39,
        18
      ],
      [
        39,
        29
      ],
      [
        15,
        18
      ],
      [
        26,
        20
      ],
      [
        19,
        25
      ],
      [
        10,
        39
      ],
      [
        33,
        39
      ],
      [
        16,
        42
      ],
      [
        28,
        42
      ]
    ],
    "posts": [
      [
        9,
        6
      ],
      [
        34,
        6
      ],
      [
        7,
        18
      ],
      [
        12,
        29
      ],
      [
        29,
        17
      ],
      [
        36,
        31
      ],
      [
        19,
        28
      ],
      [
        23,
        33
      ],
      [
        14,
        39
      ],
      [
        29,
        40
      ]
    ],
    "ridge": [
      [
        7,
        7,
        36,
        7
      ],
      [
        9,
        15,
        9,
        31
      ],
      [
        33,
        15,
        33,
        34
      ],
      [
        17,
        30,
        24,
        30
      ],
      [
        12,
        38,
        31,
        38
      ]
    ],
    "fixtures": [
      [
        8,
        8,
        "audience-bench",
        "pack4:058"
      ],
      [
        30,
        8,
        "audience-bench",
        "pack4:058"
      ],
      [
        6,
        20,
        "prop-table",
        "pack4:059"
      ],
      [
        36,
        22,
        "costume-storage",
        "pack4:057"
      ],
      [
        19,
        31,
        "stage-table",
        "pack4:059"
      ],
      [
        12,
        40,
        "backstage-stock",
        "pack4:057"
      ],
      [
        30,
        39,
        "scenery-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        18,
        7,
        "unlit-lantern"
      ],
      [
        28,
        32,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Broad shaded audience gallery",
        "uses": [
          "audience-area",
          "public-circulation"
        ],
        "bounds": {
          "x0": 5,
          "x1": 38,
          "z0": 3,
          "z1": 11
        },
        "target": [
          21,
          7
        ]
      },
      {
        "name": "West rehearsal passage",
        "uses": [
          "rehearsal"
        ],
        "bounds": {
          "x0": 5,
          "x1": 14,
          "z0": 13,
          "z1": 32
        },
        "target": [
          10,
          23
        ]
      },
      {
        "name": "East costume arcade",
        "uses": [
          "costumes"
        ],
        "bounds": {
          "x0": 27,
          "x1": 38,
          "z0": 13,
          "z1": 35
        },
        "target": [
          32,
          24
        ]
      },
      {
        "name": "Covered bridge stage",
        "uses": [
          "stage"
        ],
        "bounds": {
          "x0": 16,
          "x1": 25,
          "z0": 26,
          "z1": 34
        },
        "target": [
          21,
          29
        ]
      },
      {
        "name": "Rear scenery workshop",
        "uses": [
          "backstage"
        ],
        "bounds": {
          "x0": 11,
          "x1": 32,
          "z0": 36,
          "z1": 41
        },
        "target": [
          21,
          39
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "front twin doorway"
      ],
      [
        "exterior",
        "audience-area",
        "front twin doorway"
      ],
      [
        "audience-area",
        "rehearsal",
        "west screened opening"
      ],
      [
        "audience-area",
        "costumes",
        "east screened opening"
      ],
      [
        "rehearsal",
        "stage",
        "west stage doorway"
      ],
      [
        "costumes",
        "stage",
        "east stage doorway"
      ],
      [
        "stage",
        "backstage",
        "rear scenery doors"
      ]
    ],
    "signature": "Two long independently accessed covered side wings encircle a true open-air central courtyard, joining a transverse rear stage and distinct scenery workshop."
  }
];
const SCHEMA='mythwrought.building-pool.roadmap-2.v1';
const M={foundation:'pack1:002',floor:'pack2:013',wall:'pack2:015',window:'pack4:030',decor:'pack4:035',door:'pack2:020'};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),openings=[];
 const put=(x,y,z,kind,material,role)=>{const k=key(x,y,z);if(cells.has(k)||![x,y,z].every(Number.isInteger)||x<0||y<0||z<0||x>=s.extents.x||y>=s.extents.y||z>=s.extents.z)throw Error('invalid source cell '+k);cells.set(k,{x,y,z,kind,material,...(role?{role}:{})});};
 for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));
 const inside=(x,z)=>mask.has(xz(x,z));
 const roof=s.biome==='snow'?'pack3:025':'pack3:023';
 for(const k of mask){const [x,z]=k.split(',').map(Number);put(x,0,z,'foundation',M.foundation);put(x,1,z,'floor',M.floor);if(dirs.some(([dx,dz])=>!inside(x+dx,z+dz)))for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'exterior');put(x,6,z,'roof',roof);}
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
 return {schema:SCHEMA,id:['r2',s.category,s.biome,s.size,String(s.variation).padStart(2,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,variation:s.variation,title:s.title,extents:s.extents,status:'authored-candidate',isolated:true,worldPlaced:false,numericIdsAssigned:false,creatorApproval:false,worldRegistration:false,architecturalSignature:s.signature,roof:{form:'covered asymmetric footprint with supported source ridges',biomeSpecific:true},rooms:s.rooms.map(({target,...room})=>room),routeTargets:s.rooms.map(({name,target:[x,z]})=>({name,x,z})),circulation:s.links.map(([from,to,via])=>({from,to,via})),features:s.rooms.flatMap(r=>r.uses),openings,voxels,sourceSupportAudits:s.posts.map(([x,z])=>({x,z,roofElevation:6})),unresolvedDependencies:refs.map(ref=>({ref,issue:'Original physical family variant, orientation, occupied offsets, collision, support, structural span, mounting, WebGL2 and integration are unqualified'}))};
}

export function getEn03Theaters(){return SPECS.map(build);}

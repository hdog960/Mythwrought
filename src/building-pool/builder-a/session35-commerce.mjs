import {repairRoof} from './session09-roof-repairs.mjs';
// S35 isolated original 2A designs.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "temperate",
    "size": "medium",
    "variation": 4,
    "title": "Rowanlight Meridian Arcanum",
    "extents": {
      "x": 60,
      "y": 10,
      "z": 52
    },
    "parts": [
      [
        19,
        5,
        35,
        21
      ],
      [
        5,
        12,
        18,
        28
      ],
      [
        36,
        12,
        49,
        28
      ],
      [
        23,
        22,
        31,
        33
      ],
      [
        15,
        34,
        40,
        45
      ]
    ],
    "partitions": [
      [
        "x",
        19,
        12,
        21,
        [
          16,
          17
        ]
      ],
      [
        "x",
        35,
        12,
        21,
        [
          16,
          17
        ]
      ],
      [
        "z",
        21,
        23,
        31,
        [
          26,
          27
        ]
      ],
      [
        "z",
        34,
        23,
        31,
        [
          26,
          27
        ]
      ]
    ],
    "entry": [
      [
        26,
        5
      ],
      [
        27,
        5
      ]
    ],
    "posts": [
      [
        24,
        11
      ],
      [
        30,
        16
      ],
      [
        10,
        17
      ],
      [
        14,
        23
      ],
      [
        40,
        17
      ],
      [
        45,
        23
      ],
      [
        27,
        28
      ],
      [
        21,
        38
      ],
      [
        29,
        39
      ],
      [
        36,
        40
      ]
    ],
    "ridge": [
      [
        21,
        7,
        33,
        7
      ],
      [
        21,
        19,
        33,
        19
      ],
      [
        7,
        14,
        16,
        14
      ],
      [
        38,
        26,
        47,
        26
      ],
      [
        17,
        43,
        38,
        43
      ]
    ],
    "fixtures": [
      [
        22,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        32,
        10,
        "arcane-display",
        "pack5:087"
      ],
      [
        10,
        21,
        "arcane-display",
        "pack5:087"
      ],
      [
        42,
        20,
        "arcane-display",
        "pack5:088"
      ],
      [
        20,
        40,
        "stock-crate",
        "pack4:057"
      ],
      [
        34,
        41,
        "preparation-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        21,
        9,
        "unlit-lantern"
      ],
      [
        33,
        18,
        "unlit-lantern"
      ],
      [
        7,
        16,
        "unlit-lantern"
      ],
      [
        47,
        25,
        "unlit-lantern"
      ],
      [
        17,
        36,
        "unlit-lantern"
      ],
      [
        38,
        43,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Meridian public counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 20,
          "z0": 6,
          "x1": 34,
          "z1": 20
        },
        "target": [
          27,
          13
        ]
      },
      {
        "name": "West relic gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 6,
          "z0": 13,
          "x1": 18,
          "z1": 27
        },
        "target": [
          12,
          19
        ]
      },
      {
        "name": "East arcane gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 36,
          "z0": 13,
          "x1": 48,
          "z1": 27
        },
        "target": [
          43,
          18
        ]
      },
      {
        "name": "South sealed reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 16,
          "z0": 35,
          "x1": 39,
          "z1": 44
        },
        "target": [
          27,
          40
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north paired entrance"
      ],
      [
        "sales-floor",
        "arcane-display",
        "paired lateral galleries"
      ],
      [
        "sales-floor",
        "storage",
        "south meridian passage"
      ]
    ],
    "signature": "A cross-shaped arcanum with two offset relic galleries and a narrow axial return leading to a broad sealed stock hall.",
    "windows": [
      [
        19,
        6
      ],
      [
        19,
        11
      ],
      [
        19,
        21
      ],
      [
        20,
        5
      ],
      [
        25,
        5
      ],
      [
        30,
        5
      ],
      [
        34,
        21
      ],
      [
        35,
        10
      ],
      [
        5,
        15
      ],
      [
        5,
        20
      ],
      [
        5,
        25
      ],
      [
        7,
        28
      ],
      [
        8,
        12
      ],
      [
        12,
        28
      ],
      [
        13,
        12
      ],
      [
        17,
        28
      ],
      [
        18,
        12
      ],
      [
        18,
        22
      ],
      [
        18,
        27
      ],
      [
        36,
        24
      ],
      [
        37,
        28
      ],
      [
        38,
        12
      ],
      [
        42,
        28
      ],
      [
        43,
        12
      ],
      [
        47,
        28
      ],
      [
        48,
        12
      ],
      [
        49,
        16
      ],
      [
        49,
        21
      ],
      [
        49,
        26
      ],
      [
        23,
        22
      ],
      [
        23,
        27
      ],
      [
        23,
        32
      ],
      [
        31,
        24
      ],
      [
        31,
        29
      ],
      [
        15,
        35
      ],
      [
        15,
        40
      ],
      [
        16,
        34
      ],
      [
        20,
        45
      ],
      [
        21,
        34
      ],
      [
        25,
        45
      ],
      [
        30,
        45
      ],
      [
        35,
        45
      ],
      [
        36,
        34
      ],
      [
        40,
        35
      ],
      [
        40,
        40
      ]
    ]
  },
  {
    "category": "pet-shop",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 1,
    "title": "Fernhaven Twin-Glade Menagerie",
    "extents": {
      "x": 60,
      "y": 10,
      "z": 52
    },
    "parts": [
      [
        7,
        5,
        25,
        20
      ],
      [
        26,
        12,
        42,
        18
      ],
      [
        43,
        7,
        53,
        25
      ],
      [
        9,
        21,
        17,
        32
      ],
      [
        6,
        33,
        29,
        44
      ],
      [
        30,
        37,
        39,
        43
      ],
      [
        40,
        30,
        53,
        44
      ],
      [
        46,
        26,
        53,
        29
      ]
    ],
    "partitions": [
      [
        "x",
        25,
        12,
        18,
        [
          14,
          15
        ]
      ],
      [
        "x",
        43,
        12,
        18,
        [
          14,
          15
        ]
      ],
      [
        "z",
        20,
        9,
        17,
        [
          12,
          13
        ]
      ],
      [
        "z",
        33,
        9,
        17,
        [
          12,
          13
        ]
      ],
      [
        "x",
        29,
        37,
        43,
        [
          40,
          41
        ]
      ],
      [
        "x",
        40,
        37,
        43,
        [
          40,
          41
        ]
      ],
      [
        "z",
        25,
        46,
        53,
        [
          49,
          50
        ]
      ],
      [
        "z",
        30,
        46,
        53,
        [
          49,
          50
        ]
      ]
    ],
    "entry": [
      [
        15,
        5
      ],
      [
        16,
        5
      ]
    ],
    "posts": [
      [
        12,
        10
      ],
      [
        21,
        15
      ],
      [
        33,
        15
      ],
      [
        48,
        13
      ],
      [
        48,
        21
      ],
      [
        13,
        27
      ],
      [
        12,
        38
      ],
      [
        22,
        38
      ],
      [
        34,
        40
      ],
      [
        46,
        35
      ],
      [
        48,
        41
      ]
    ],
    "ridge": [
      [
        9,
        7,
        23,
        7
      ],
      [
        9,
        18,
        23,
        18
      ],
      [
        45,
        9,
        51,
        9
      ],
      [
        45,
        23,
        51,
        23
      ],
      [
        8,
        42,
        27,
        42
      ],
      [
        42,
        42,
        51,
        42
      ]
    ],
    "fixtures": [
      [
        10,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        22,
        9,
        "pet-supply-display",
        "pack5:087"
      ],
      [
        47,
        17,
        "animal-care-table",
        "pack4:059"
      ],
      [
        12,
        40,
        "stock-crate",
        "pack4:057"
      ],
      [
        24,
        36,
        "pet-supply-display",
        "pack5:087"
      ],
      [
        43,
        34,
        "animal-care-table",
        "pack4:059"
      ],
      [
        49,
        39,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        9,
        8,
        "unlit-lantern"
      ],
      [
        23,
        17,
        "unlit-lantern"
      ],
      [
        45,
        10,
        "unlit-lantern"
      ],
      [
        51,
        23,
        "unlit-lantern"
      ],
      [
        8,
        35,
        "unlit-lantern"
      ],
      [
        51,
        42,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Fern public supply hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "z0": 6,
          "x1": 24,
          "z1": 19
        },
        "target": [
          18,
          12
        ]
      },
      {
        "name": "East empty glade display",
        "uses": [
          "empty-animal-display",
          "animal-care"
        ],
        "bounds": {
          "x0": 44,
          "z0": 8,
          "x1": 52,
          "z1": 24
        },
        "target": [
          49,
          18
        ]
      },
      {
        "name": "West feed reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 7,
          "z0": 34,
          "x1": 28,
          "z1": 43
        },
        "target": [
          18,
          39
        ]
      },
      {
        "name": "South-east sheltered care",
        "uses": [
          "animal-care",
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 41,
          "z0": 31,
          "x1": 52,
          "z1": 43
        },
        "target": [
          48,
          37
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north paired entrance"
      ],
      [
        "sales-floor",
        "empty-animal-display",
        "east glade passage"
      ],
      [
        "sales-floor",
        "storage",
        "west feed passage"
      ],
      [
        "empty-animal-display",
        "animal-care",
        "east sheltered return"
      ]
    ],
    "signature": "A four-wing forest menagerie with an enclosed open glade, an offset north arcade, and two independent narrow return passages.",
    "windows": [
      [
        7,
        8
      ],
      [
        7,
        13
      ],
      [
        7,
        18
      ],
      [
        10,
        5
      ],
      [
        20,
        5
      ],
      [
        20,
        20
      ],
      [
        25,
        10
      ],
      [
        27,
        18
      ],
      [
        28,
        12
      ],
      [
        32,
        18
      ],
      [
        33,
        12
      ],
      [
        37,
        18
      ],
      [
        38,
        12
      ],
      [
        42,
        18
      ],
      [
        43,
        22
      ],
      [
        45,
        25
      ],
      [
        48,
        7
      ],
      [
        53,
        12
      ],
      [
        53,
        17
      ],
      [
        53,
        22
      ],
      [
        9,
        21
      ],
      [
        9,
        26
      ],
      [
        9,
        31
      ],
      [
        17,
        23
      ],
      [
        17,
        28
      ],
      [
        6,
        34
      ],
      [
        6,
        39
      ],
      [
        7,
        33
      ],
      [
        11,
        44
      ],
      [
        16,
        44
      ],
      [
        21,
        44
      ],
      [
        22,
        33
      ],
      [
        26,
        44
      ],
      [
        27,
        33
      ],
      [
        29,
        36
      ],
      [
        32,
        43
      ],
      [
        33,
        37
      ],
      [
        37,
        43
      ],
      [
        38,
        37
      ],
      [
        40,
        35
      ],
      [
        41,
        44
      ],
      [
        45,
        30
      ],
      [
        46,
        44
      ],
      [
        51,
        44
      ],
      [
        53,
        32
      ],
      [
        53,
        37
      ],
      [
        53,
        42
      ],
      [
        46,
        29
      ],
      [
        53,
        27
      ]
    ]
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
 const roof=s.biome==='snow'?'pack3:025':s.biome==='enchanted-forest'?'pack3:026':'pack3:023';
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
export function getBuilderASession35(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}

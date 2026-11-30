import {repairRoof} from './session09-roof-repairs.mjs';
// New original, full-deck design at source; no repair count for this ID.
const SPECS=[
  {
    "category": "butcher",
    "biome": "desert",
    "size": "large",
    "variation": 2,
    "title": "Dunecairn Crescent Caravan Provisioners",
    "extents": {
      "x": 95,
      "y": 10,
      "z": 72
    },
    "parts": [
      [
        3,
        6,
        20,
        31
      ],
      [
        21,
        24,
        30,
        29
      ],
      [
        31,
        19,
        49,
        42
      ],
      [
        50,
        34,
        57,
        38
      ],
      [
        58,
        32,
        81,
        57
      ],
      [
        63,
        58,
        68,
        64
      ],
      [
        61,
        65,
        87,
        69
      ],
      [
        31,
        6,
        38,
        18
      ],
      [
        32,
        2,
        54,
        5
      ]
    ],
    "partitions": [
      [
        "x",
        20,
        24,
        29,
        [
          26,
          27
        ]
      ],
      [
        "x",
        31,
        24,
        29,
        [
          26,
          27
        ]
      ],
      [
        "z",
        19,
        32,
        38,
        [
          34,
          35
        ]
      ],
      [
        "z",
        6,
        32,
        38,
        [
          34,
          35
        ]
      ],
      [
        "z",
        29,
        32,
        48,
        [
          40,
          41
        ]
      ],
      [
        "x",
        49,
        34,
        38,
        [
          35,
          36
        ]
      ],
      [
        "x",
        58,
        34,
        38,
        [
          35,
          36
        ]
      ],
      [
        "z",
        45,
        59,
        80,
        [
          68,
          69
        ]
      ],
      [
        "z",
        57,
        63,
        68,
        [
          65,
          66
        ]
      ],
      [
        "z",
        65,
        63,
        68,
        [
          65,
          66
        ]
      ]
    ],
    "entry": [
      [
        3,
        18
      ],
      [
        3,
        19
      ]
    ],
    "windows": [
      [
        3,
        9
      ],
      [
        3,
        26
      ],
      [
        8,
        6
      ],
      [
        16,
        6
      ],
      [
        20,
        12
      ],
      [
        7,
        31
      ],
      [
        16,
        31
      ],
      [
        31,
        8
      ],
      [
        38,
        13
      ],
      [
        34,
        2
      ],
      [
        48,
        2
      ],
      [
        54,
        3
      ],
      [
        49,
        22
      ],
      [
        44,
        19
      ],
      [
        31,
        33
      ],
      [
        49,
        40
      ],
      [
        36,
        42
      ],
      [
        43,
        42
      ],
      [
        58,
        49
      ],
      [
        64,
        32
      ],
      [
        75,
        32
      ],
      [
        81,
        38
      ],
      [
        81,
        53
      ],
      [
        76,
        57
      ],
      [
        61,
        67
      ],
      [
        87,
        67
      ],
      [
        75,
        69
      ],
      [
        81,
        69
      ]
    ],
    "posts": [
      [
        8,
        10
      ],
      [
        16,
        23
      ],
      [
        8,
        27
      ],
      [
        34,
        10
      ],
      [
        36,
        15
      ],
      [
        37,
        23
      ],
      [
        45,
        26
      ],
      [
        35,
        35
      ],
      [
        45,
        39
      ],
      [
        63,
        36
      ],
      [
        76,
        39
      ],
      [
        63,
        51
      ],
      [
        75,
        54
      ],
      [
        72,
        67
      ],
      [
        82,
        67
      ]
    ],
    "ridge": [
      [
        7,
        14,
        17,
        14
      ],
      [
        34,
        8,
        34,
        16
      ],
      [
        35,
        3,
        51,
        3
      ],
      [
        35,
        23,
        46,
        23
      ],
      [
        37,
        36,
        46,
        36
      ],
      [
        62,
        39,
        78,
        39
      ],
      [
        62,
        51,
        78,
        51
      ],
      [
        73,
        67,
        84,
        67
      ]
    ],
    "fixtures": [
      [
        8,
        17,
        "service-counter",
        "pack5:086"
      ],
      [
        15,
        11,
        "provision-display",
        "pack5:087"
      ],
      [
        9,
        24,
        "vendor-display",
        "pack5:087"
      ],
      [
        34,
        13,
        "weighing-table",
        "pack4:059"
      ],
      [
        43,
        4,
        "stock-crate",
        "pack4:057"
      ],
      [
        35,
        25,
        "packing-table",
        "pack4:059"
      ],
      [
        44,
        32,
        "preparation-table",
        "pack4:059"
      ],
      [
        39,
        38,
        "cutting-table",
        "pack4:059"
      ],
      [
        64,
        38,
        "distribution-table",
        "pack4:059"
      ],
      [
        75,
        41,
        "stock-crate",
        "pack4:057"
      ],
      [
        62,
        53,
        "cold-stock",
        "pack4:057"
      ],
      [
        77,
        53,
        "cold-store-rack",
        "pack5:087"
      ],
      [
        69,
        66,
        "dispatch-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        11,
        27,
        "unlit-lantern"
      ],
      [
        42,
        25,
        "unlit-lantern"
      ],
      [
        78,
        50,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West caravan provision hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 19,
          "z0": 7,
          "z1": 30
        },
        "target": [
          12,
          18
        ]
      },
      {
        "name": "North weighing corridor",
        "uses": [
          "weighing"
        ],
        "bounds": {
          "x0": 32,
          "x1": 37,
          "z0": 7,
          "z1": 18
        },
        "target": [
          35,
          12
        ]
      },
      {
        "name": "Northern stock annex",
        "uses": [
          "stock"
        ],
        "bounds": {
          "x0": 33,
          "x1": 53,
          "z0": 3,
          "z1": 4
        },
        "target": [
          40,
          4
        ]
      },
      {
        "name": "Central packing gallery",
        "uses": [
          "packing"
        ],
        "bounds": {
          "x0": 32,
          "x1": 48,
          "z0": 20,
          "z1": 28
        },
        "target": [
          40,
          25
        ]
      },
      {
        "name": "Central preparation pavilion",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 32,
          "x1": 48,
          "z0": 30,
          "z1": 41
        },
        "target": [
          41,
          35
        ]
      },
      {
        "name": "East distribution hall",
        "uses": [
          "distribution"
        ],
        "bounds": {
          "x0": 59,
          "x1": 80,
          "z0": 33,
          "z1": 44
        },
        "target": [
          70,
          40
        ]
      },
      {
        "name": "East cold storage",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 59,
          "x1": 80,
          "z0": 46,
          "z1": 56
        },
        "target": [
          70,
          52
        ]
      },
      {
        "name": "Southern dispatch annex",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 62,
          "x1": 86,
          "z0": 66,
          "z1": 68
        },
        "target": [
          76,
          66
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west entry"
      ],
      [
        "sales-floor",
        "packing",
        "covered bridge"
      ],
      [
        "packing",
        "weighing",
        "north screen"
      ],
      [
        "weighing",
        "stock",
        "north doors"
      ],
      [
        "packing",
        "butcher-workspace",
        "central doors"
      ],
      [
        "butcher-workspace",
        "distribution",
        "east bridge"
      ],
      [
        "distribution",
        "cold-storage",
        "east screen"
      ],
      [
        "cold-storage",
        "dispatch",
        "south link"
      ]
    ],
    "signature": "Four elongated crescent-offset service masses with narrow covered bridges and a separately screened northern inventory annex."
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

export function getBuilderASession09(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}

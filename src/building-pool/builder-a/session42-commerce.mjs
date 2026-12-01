import {repairRoof} from './session09-roof-repairs.mjs';
// S42 isolated original coordinate plans.
const SPECS=[
  {
    "category": "general-store",
    "biome": "mountain",
    "size": "large",
    "variation": 3,
    "title": "Granitefern Switchback Mercantile",
    "extents": {
      "x": 94,
      "y": 10,
      "z": 78
    },
    "parts": [
      [
        8,
        8,
        40,
        24
      ],
      [
        41,
        14,
        75,
        34
      ],
      [
        20,
        25,
        40,
        58
      ],
      [
        41,
        40,
        66,
        58
      ],
      [
        67,
        46,
        84,
        64
      ]
    ],
    "partitions": [
      [
        "x",
        40,
        14,
        24,
        [
          19,
          20
        ]
      ],
      [
        "z",
        24,
        20,
        39,
        [
          29,
          30
        ]
      ],
      [
        "x",
        40,
        40,
        58,
        [
          47,
          48
        ]
      ],
      [
        "x",
        66,
        46,
        58,
        [
          51,
          52
        ]
      ]
    ],
    "entry": [
      [
        23,
        8
      ],
      [
        24,
        8
      ]
    ],
    "posts": [
      [
        13,
        13
      ],
      [
        32,
        13
      ],
      [
        16,
        20
      ],
      [
        35,
        20
      ],
      [
        46,
        19
      ],
      [
        57,
        20
      ],
      [
        69,
        19
      ],
      [
        47,
        29
      ],
      [
        60,
        29
      ],
      [
        70,
        29
      ],
      [
        25,
        32
      ],
      [
        35,
        35
      ],
      [
        25,
        44
      ],
      [
        33,
        54
      ],
      [
        45,
        44
      ],
      [
        54,
        48
      ],
      [
        62,
        54
      ],
      [
        72,
        50
      ],
      [
        79,
        59
      ]
    ],
    "ridge": [
      [
        10,
        10,
        38,
        10
      ],
      [
        10,
        22,
        18,
        22
      ],
      [
        43,
        16,
        73,
        16
      ],
      [
        73,
        18,
        73,
        32
      ],
      [
        22,
        27,
        22,
        56
      ],
      [
        25,
        56,
        38,
        56
      ],
      [
        43,
        42,
        64,
        42
      ],
      [
        69,
        48,
        82,
        48
      ],
      [
        69,
        62,
        82,
        62
      ]
    ],
    "fixtures": [
      [
        14,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        34,
        16,
        "display-shelves",
        "pack5:087"
      ],
      [
        52,
        23,
        "display-shelves",
        "pack5:087"
      ],
      [
        30,
        40,
        "stock-crate",
        "pack4:057"
      ],
      [
        53,
        51,
        "stock-crate",
        "pack4:057"
      ],
      [
        76,
        55,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        10,
        17,
        "unlit-lantern"
      ],
      [
        38,
        12,
        "unlit-lantern"
      ],
      [
        73,
        26,
        "unlit-lantern"
      ],
      [
        22,
        38,
        "unlit-lantern"
      ],
      [
        38,
        52,
        "unlit-lantern"
      ],
      [
        64,
        45,
        "unlit-lantern"
      ],
      [
        82,
        61,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front trade hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 9,
          "z0": 9,
          "x1": 39,
          "z1": 23
        },
        "target": [
          26,
          16
        ]
      },
      {
        "name": "East stepped display gallery",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 42,
          "z0": 15,
          "x1": 74,
          "z1": 33
        },
        "target": [
          60,
          24
        ]
      },
      {
        "name": "Long stock aisle",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 21,
          "z0": 26,
          "x1": 39,
          "z1": 57
        },
        "target": [
          29,
          36
        ]
      },
      {
        "name": "Lower freight hall",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 42,
          "z0": 41,
          "x1": 65,
          "z1": 57
        },
        "target": [
          56,
          53
        ]
      },
      {
        "name": "Offset receiving annex",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 68,
          "z0": 47,
          "x1": 83,
          "z1": 63
        },
        "target": [
          77,
          58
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
        "display-shelves",
        "east aisle"
      ],
      [
        "sales-floor",
        "storage",
        "south stock passage"
      ]
    ],
    "signature": "A long mountain switchback mercantile with staggered upper display, narrow descending freight spine, and offset receiving annex.",
    "windows": [
      [
        8,
        12
      ],
      [
        8,
        17
      ],
      [
        8,
        22
      ],
      [
        11,
        24
      ],
      [
        12,
        8
      ],
      [
        16,
        24
      ],
      [
        17,
        8
      ],
      [
        22,
        8
      ],
      [
        27,
        8
      ],
      [
        32,
        8
      ],
      [
        37,
        8
      ],
      [
        40,
        10
      ],
      [
        41,
        14
      ],
      [
        41,
        34
      ],
      [
        46,
        14
      ],
      [
        46,
        34
      ],
      [
        51,
        14
      ],
      [
        51,
        34
      ],
      [
        56,
        14
      ],
      [
        56,
        34
      ],
      [
        61,
        14
      ],
      [
        61,
        34
      ],
      [
        66,
        14
      ],
      [
        66,
        34
      ],
      [
        71,
        14
      ],
      [
        71,
        34
      ],
      [
        75,
        15
      ],
      [
        75,
        20
      ],
      [
        75,
        25
      ],
      [
        75,
        30
      ],
      [
        20,
        25
      ],
      [
        20,
        30
      ],
      [
        20,
        35
      ],
      [
        20,
        40
      ],
      [
        20,
        45
      ],
      [
        20,
        50
      ],
      [
        20,
        55
      ],
      [
        22,
        58
      ],
      [
        27,
        58
      ],
      [
        32,
        58
      ],
      [
        37,
        58
      ],
      [
        40,
        35
      ],
      [
        42,
        58
      ],
      [
        45,
        40
      ],
      [
        47,
        58
      ],
      [
        50,
        40
      ],
      [
        52,
        58
      ],
      [
        55,
        40
      ],
      [
        57,
        58
      ],
      [
        60,
        40
      ],
      [
        62,
        58
      ],
      [
        65,
        40
      ],
      [
        66,
        44
      ],
      [
        67,
        63
      ],
      [
        69,
        46
      ],
      [
        71,
        64
      ],
      [
        74,
        46
      ],
      [
        76,
        64
      ],
      [
        79,
        46
      ],
      [
        81,
        64
      ],
      [
        84,
        51
      ],
      [
        84,
        56
      ],
      [
        84,
        61
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "temperate",
    "size": "large",
    "variation": 3,
    "title": "Barleybrook Twin-Court Bakehouse",
    "extents": {
      "x": 94,
      "y": 10,
      "z": 78
    },
    "parts": [
      [
        10,
        8,
        30,
        36
      ],
      [
        31,
        19,
        62,
        35
      ],
      [
        63,
        6,
        83,
        35
      ],
      [
        48,
        36,
        62,
        62
      ],
      [
        20,
        48,
        47,
        62
      ]
    ],
    "partitions": [
      [
        "x",
        30,
        19,
        35,
        [
          26,
          27
        ]
      ],
      [
        "x",
        62,
        19,
        34,
        [
          26,
          27
        ]
      ],
      [
        "z",
        35,
        48,
        62,
        [
          54,
          55
        ]
      ],
      [
        "x",
        48,
        48,
        62,
        [
          54,
          55
        ]
      ]
    ],
    "entry": [
      [
        19,
        8
      ],
      [
        20,
        8
      ]
    ],
    "posts": [
      [
        14,
        13
      ],
      [
        25,
        14
      ],
      [
        15,
        25
      ],
      [
        25,
        30
      ],
      [
        35,
        23
      ],
      [
        43,
        29
      ],
      [
        55,
        23
      ],
      [
        57,
        31
      ],
      [
        67,
        12
      ],
      [
        78,
        13
      ],
      [
        68,
        22
      ],
      [
        78,
        30
      ],
      [
        52,
        42
      ],
      [
        58,
        48
      ],
      [
        52,
        59
      ],
      [
        25,
        52
      ],
      [
        35,
        57
      ],
      [
        43,
        53
      ]
    ],
    "ridge": [
      [
        12,
        10,
        28,
        10
      ],
      [
        12,
        12,
        12,
        34
      ],
      [
        33,
        21,
        60,
        21
      ],
      [
        65,
        8,
        81,
        8
      ],
      [
        81,
        10,
        81,
        33
      ],
      [
        50,
        38,
        50,
        60
      ],
      [
        22,
        50,
        45,
        50
      ],
      [
        22,
        60,
        45,
        60
      ]
    ],
    "fixtures": [
      [
        16,
        18,
        "service-counter",
        "pack5:086"
      ],
      [
        25,
        21,
        "bread-display",
        "pack5:087"
      ],
      [
        42,
        24,
        "preparation-table",
        "pack4:059"
      ],
      [
        73,
        17,
        "oven",
        "pack5:090"
      ],
      [
        56,
        44,
        "preparation-table",
        "pack4:059"
      ],
      [
        34,
        54,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        20,
        "unlit-lantern"
      ],
      [
        28,
        15,
        "unlit-lantern"
      ],
      [
        38,
        33,
        "unlit-lantern"
      ],
      [
        80,
        19,
        "unlit-lantern"
      ],
      [
        60,
        39,
        "unlit-lantern"
      ],
      [
        22,
        56,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Tall west sales chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 11,
          "z0": 9,
          "x1": 29,
          "z1": 35
        },
        "target": [
          21,
          17
        ]
      },
      {
        "name": "Crosswise dough bridge",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 32,
          "z0": 20,
          "x1": 61,
          "z1": 34
        },
        "target": [
          46,
          27
        ]
      },
      {
        "name": "East oven house",
        "uses": [
          "oven"
        ],
        "bounds": {
          "x0": 64,
          "z0": 7,
          "x1": 82,
          "z1": 34
        },
        "target": [
          75,
          23
        ]
      },
      {
        "name": "South cooling corridor",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 49,
          "z0": 36,
          "x1": 61,
          "z1": 61
        },
        "target": [
          55,
          52
        ]
      },
      {
        "name": "Flour reserve wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 21,
          "z0": 49,
          "x1": 47,
          "z1": 61
        },
        "target": [
          32,
          56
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
        "food-preparation",
        "east dough passage"
      ],
      [
        "food-preparation",
        "oven",
        "east oven passage"
      ],
      [
        "food-preparation",
        "storage",
        "south return"
      ]
    ],
    "signature": "An asymmetric twin-court bakehouse with a crosswise dough bridge, separate tall oven wing and narrow south cooling passage returning west to the flour reserve.",
    "windows": [
      [
        10,
        10
      ],
      [
        10,
        15
      ],
      [
        10,
        20
      ],
      [
        10,
        25
      ],
      [
        10,
        30
      ],
      [
        10,
        35
      ],
      [
        12,
        8
      ],
      [
        14,
        36
      ],
      [
        17,
        8
      ],
      [
        19,
        36
      ],
      [
        22,
        8
      ],
      [
        24,
        36
      ],
      [
        27,
        8
      ],
      [
        29,
        36
      ],
      [
        30,
        10
      ],
      [
        30,
        15
      ],
      [
        31,
        19
      ],
      [
        35,
        35
      ],
      [
        36,
        19
      ],
      [
        40,
        35
      ],
      [
        41,
        19
      ],
      [
        45,
        35
      ],
      [
        46,
        19
      ],
      [
        51,
        19
      ],
      [
        56,
        19
      ],
      [
        61,
        19
      ],
      [
        63,
        7
      ],
      [
        63,
        12
      ],
      [
        63,
        17
      ],
      [
        64,
        6
      ],
      [
        65,
        35
      ],
      [
        69,
        6
      ],
      [
        70,
        35
      ],
      [
        74,
        6
      ],
      [
        75,
        35
      ],
      [
        79,
        6
      ],
      [
        80,
        35
      ],
      [
        83,
        7
      ],
      [
        83,
        12
      ],
      [
        83,
        17
      ],
      [
        83,
        22
      ],
      [
        83,
        27
      ],
      [
        83,
        32
      ],
      [
        48,
        37
      ],
      [
        48,
        42
      ],
      [
        48,
        47
      ],
      [
        48,
        62
      ],
      [
        53,
        62
      ],
      [
        58,
        62
      ],
      [
        62,
        38
      ],
      [
        62,
        43
      ],
      [
        62,
        48
      ],
      [
        62,
        53
      ],
      [
        62,
        58
      ],
      [
        20,
        50
      ],
      [
        20,
        55
      ],
      [
        20,
        60
      ],
      [
        22,
        48
      ],
      [
        23,
        62
      ],
      [
        27,
        48
      ],
      [
        28,
        62
      ],
      [
        32,
        48
      ],
      [
        33,
        62
      ],
      [
        37,
        48
      ],
      [
        38,
        62
      ],
      [
        42,
        48
      ],
      [
        43,
        62
      ],
      [
        47,
        48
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
export function getBuilderASession42(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}

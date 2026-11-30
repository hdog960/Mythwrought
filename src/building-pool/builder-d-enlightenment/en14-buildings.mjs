// EN14 original asymmetric cloth court and three-finger reading house; unchanged EN12 full-deck compiler.
const SPECS=[
  {
    "category": "tailor",
    "biome": "temperate",
    "size": "medium",
    "variation": 3,
    "title": "Threadwillow Twin-Recess Cloth Court",
    "extents": {
      "x": 58,
      "y": 10,
      "z": 51
    },
    "parts": [
      [
        18,
        3,
        39,
        12
      ],
      [
        24,
        12,
        33,
        38
      ],
      [
        4,
        18,
        24,
        29
      ],
      [
        33,
        30,
        51,
        44
      ]
    ],
    "partitions": [
      [
        "z",
        12,
        24,
        33,
        [
          28,
          29
        ]
      ],
      [
        "x",
        24,
        18,
        29,
        [
          23,
          24
        ]
      ],
      [
        "x",
        33,
        30,
        38,
        [
          34,
          35
        ]
      ]
    ],
    "entry": [
      [
        27,
        3
      ],
      [
        28,
        3
      ]
    ],
    "windows": [
      [
        21,
        3
      ],
      [
        34,
        3
      ],
      [
        18,
        7
      ],
      [
        39,
        8
      ],
      [
        21,
        12
      ],
      [
        36,
        12
      ],
      [
        24,
        15
      ],
      [
        33,
        16
      ],
      [
        4,
        21
      ],
      [
        4,
        26
      ],
      [
        9,
        18
      ],
      [
        17,
        18
      ],
      [
        10,
        29
      ],
      [
        19,
        29
      ],
      [
        24,
        33
      ],
      [
        24,
        36
      ],
      [
        39,
        30
      ],
      [
        46,
        30
      ],
      [
        51,
        34
      ],
      [
        51,
        40
      ],
      [
        39,
        44
      ],
      [
        47,
        44
      ],
      [
        33,
        41
      ]
    ],
    "posts": [
      [
        22,
        7
      ],
      [
        34,
        8
      ],
      [
        27,
        17
      ],
      [
        30,
        26
      ],
      [
        8,
        22
      ],
      [
        17,
        24
      ],
      [
        27,
        33
      ],
      [
        37,
        34
      ],
      [
        44,
        37
      ],
      [
        47,
        40
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        24,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        35,
        6,
        "fabric-display",
        "pack5:087"
      ],
      [
        11,
        22,
        "garment-display",
        "pack5:087"
      ],
      [
        19,
        26,
        "cutting-table",
        "pack4:059"
      ],
      [
        27,
        29,
        "work-table",
        "pack4:059"
      ],
      [
        40,
        36,
        "fitting-bench",
        "pack4:058"
      ],
      [
        46,
        35,
        "stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        30,
        6,
        "unlit-lantern"
      ],
      [
        13,
        26,
        "unlit-lantern"
      ],
      [
        43,
        41,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North cloth sales gallery",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 19,
          "z0": 4,
          "x1": 38,
          "z1": 11
        },
        "target": [
          28,
          8
        ]
      },
      {
        "name": "Long measuring spine",
        "uses": [
          "measuring"
        ],
        "bounds": {
          "x0": 25,
          "z0": 13,
          "x1": 32,
          "z1": 37
        },
        "target": [
          28,
          20
        ]
      },
      {
        "name": "West garment display court",
        "uses": [
          "garment-display"
        ],
        "bounds": {
          "x0": 5,
          "z0": 19,
          "x1": 23,
          "z1": 28
        },
        "target": [
          14,
          23
        ]
      },
      {
        "name": "East fitting and sewing hall",
        "uses": [
          "fitting-area",
          "sewing"
        ],
        "bounds": {
          "x0": 34,
          "z0": 31,
          "x1": 50,
          "z1": 43
        },
        "target": [
          44,
          34
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "double entrance"
      ],
      [
        "sales-floor",
        "measuring",
        "double portal"
      ],
      [
        "measuring",
        "garment-display",
        "west double portal"
      ],
      [
        "measuring",
        "fitting-area",
        "east double portal"
      ]
    ],
    "signature": "A broad northern cloth hall feeds a narrow long measuring spine, with a long westward display arm and a much deeper southeastern fitting room."
  },
  {
    "category": "bookshop",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Duneglyph Three-Finger Reading House",
    "extents": {
      "x": 42,
      "y": 10,
      "z": 36
    },
    "parts": [
      [
        3,
        3,
        11,
        27
      ],
      [
        11,
        19,
        36,
        27
      ],
      [
        19,
        6,
        26,
        19
      ],
      [
        30,
        11,
        36,
        19
      ]
    ],
    "partitions": [
      [
        "x",
        11,
        19,
        27,
        [
          22,
          23
        ]
      ],
      [
        "z",
        19,
        19,
        26,
        [
          22,
          23
        ]
      ],
      [
        "z",
        19,
        30,
        36,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        6,
        3
      ],
      [
        7,
        3
      ]
    ],
    "windows": [
      [
        4,
        3
      ],
      [
        9,
        3
      ],
      [
        3,
        8
      ],
      [
        3,
        15
      ],
      [
        3,
        22
      ],
      [
        11,
        8
      ],
      [
        11,
        15
      ],
      [
        7,
        27
      ],
      [
        15,
        19
      ],
      [
        15,
        27
      ],
      [
        19,
        10
      ],
      [
        26,
        12
      ],
      [
        22,
        6
      ],
      [
        28,
        19
      ],
      [
        30,
        14
      ],
      [
        36,
        14
      ],
      [
        33,
        11
      ],
      [
        36,
        24
      ],
      [
        25,
        27
      ],
      [
        32,
        27
      ]
    ],
    "posts": [
      [
        6,
        9
      ],
      [
        8,
        16
      ],
      [
        6,
        23
      ],
      [
        15,
        23
      ],
      [
        22,
        23
      ],
      [
        23,
        10
      ],
      [
        33,
        15
      ],
      [
        32,
        24
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        5,
        12,
        "service-counter",
        "pack5:086"
      ],
      [
        8,
        20,
        "bookshelves",
        "pack5:087"
      ],
      [
        17,
        25,
        "reading-bench",
        "pack4:058"
      ],
      [
        24,
        14,
        "book-display",
        "pack5:087"
      ],
      [
        31,
        17,
        "copying-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        8,
        7,
        "unlit-lantern"
      ],
      [
        27,
        24,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Long folio sales corridor",
        "uses": [
          "sales-floor",
          "service-counter",
          "bookshelves"
        ],
        "bounds": {
          "x0": 4,
          "z0": 4,
          "x1": 10,
          "z1": 26
        },
        "target": [
          7,
          14
        ]
      },
      {
        "name": "Rear transverse reading hall",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 12,
          "z0": 20,
          "x1": 35,
          "z1": 26
        },
        "target": [
          19,
          24
        ]
      },
      {
        "name": "Tall central archive finger",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 20,
          "z0": 7,
          "x1": 25,
          "z1": 18
        },
        "target": [
          22,
          14
        ]
      },
      {
        "name": "Short eastern copying finger",
        "uses": [
          "copying"
        ],
        "bounds": {
          "x0": 31,
          "z0": 12,
          "x1": 35,
          "z1": 18
        },
        "target": [
          34,
          15
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "double entrance"
      ],
      [
        "sales-floor",
        "reading-area",
        "east double portal"
      ],
      [
        "reading-area",
        "archive",
        "north double portal"
      ],
      [
        "reading-area",
        "copying",
        "north double portal"
      ]
    ],
    "signature": "A long west sales finger and two asymmetric northern archive fingers branch from a low rear reading spine, enclosing two open desert light wells."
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
 const roof=s.biome==='snow'?'pack3:025':'pack3:023';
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










export function getEn14Buildings(){return SPECS.map(build);}

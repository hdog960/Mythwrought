// Builder A S02 — original 2B coordinate-authored candidate blueprints. No runtime registration.
const SPECS=[
  {
    "category": "tailor",
    "biome": "snow",
    "size": "small",
    "variation": 3,
    "title": "Winterthread Switchback Clothiers",
    "extents": {
      "x": 29,
      "y": 10,
      "z": 26
    },
    "parts": [
      [
        2,
        2,
        22,
        14
      ],
      [
        10,
        15,
        27,
        24
      ]
    ],
    "partitions": [
      [
        "x",
        14,
        3,
        13,
        [
          8,
          9
        ]
      ],
      [
        "z",
        14,
        10,
        22,
        [
          17,
          18
        ]
      ]
    ],
    "entry": [
      [
        8,
        2
      ],
      [
        9,
        2
      ]
    ],
    "windows": [
      [
        4,
        2
      ],
      [
        19,
        2
      ],
      [
        2,
        7
      ],
      [
        22,
        6
      ],
      [
        27,
        19
      ],
      [
        14,
        24
      ],
      [
        23,
        24
      ]
    ],
    "posts": [
      [
        7,
        11
      ],
      [
        19,
        5
      ],
      [
        13,
        19
      ],
      [
        24,
        21
      ]
    ],
    "ridge": [
      [
        4,
        6,
        12,
        6
      ],
      [
        12,
        18,
        25,
        18
      ]
    ],
    "fixtures": [
      [
        5,
        5,
        "garment-display",
        "pack5:087"
      ],
      [
        5,
        9,
        "garment-display",
        "pack5:087"
      ],
      [
        11,
        5,
        "service-counter",
        "pack5:086"
      ],
      [
        20,
        10,
        "fitting-bench",
        "pack4:058"
      ],
      [
        14,
        21,
        "cutting-table",
        "pack4:059"
      ],
      [
        23,
        17,
        "fabric-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        10,
        11,
        "unlit-lantern"
      ],
      [
        21,
        22,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front garment gallery",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 3,
          "x1": 13,
          "z0": 3,
          "z1": 13
        },
        "target": [
          8,
          7
        ]
      },
      {
        "name": "Screened winter fitting room",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 15,
          "x1": 21,
          "z0": 3,
          "z1": 13
        },
        "target": [
          19,
          8
        ]
      },
      {
        "name": "Rear cutting and fabric room",
        "uses": [
          "cutting-area"
        ],
        "bounds": {
          "x0": 11,
          "x1": 26,
          "z0": 16,
          "z1": 23
        },
        "target": [
          19,
          20
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front double entrance"
      ],
      [
        "sales-floor",
        "fitting-area",
        "screened double doorway"
      ],
      [
        "fitting-area",
        "cutting-area",
        "rear double doorway"
      ]
    ],
    "signature": "Offset rear cutting wing, enclosed lateral fitting room, two separate roof ridges and recessed rear wall; sheltered winter trade."
  },
  {
    "category": "bookshop",
    "biome": "desert",
    "size": "small",
    "variation": 4,
    "title": "Sunquill Forked Archive",
    "extents": {
      "x": 27,
      "y": 10,
      "z": 25
    },
    "parts": [
      [
        3,
        2,
        25,
        12
      ],
      [
        3,
        13,
        15,
        23
      ],
      [
        16,
        9,
        23,
        19
      ]
    ],
    "partitions": [
      [
        "z",
        12,
        3,
        25,
        [
          8,
          9,
          19,
          20
        ]
      ],
      [
        "x",
        15,
        13,
        19,
        [
          15,
          16
        ]
      ]
    ],
    "entry": [
      [
        13,
        2
      ],
      [
        14,
        2
      ]
    ],
    "windows": [
      [
        5,
        2
      ],
      [
        23,
        2
      ],
      [
        3,
        7
      ],
      [
        25,
        6
      ],
      [
        3,
        18
      ],
      [
        7,
        23
      ],
      [
        23,
        15
      ],
      [
        20,
        19
      ]
    ],
    "posts": [
      [
        9,
        5
      ],
      [
        21,
        7
      ],
      [
        6,
        17
      ],
      [
        19,
        15
      ]
    ],
    "ridge": [
      [
        6,
        4,
        22,
        4
      ],
      [
        9,
        15,
        9,
        21
      ],
      [
        18,
        11,
        22,
        11
      ]
    ],
    "fixtures": [
      [
        6,
        6,
        "bookshelf",
        "pack5:087"
      ],
      [
        6,
        9,
        "bookshelf",
        "pack5:087"
      ],
      [
        18,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        5,
        15,
        "archive-shelf",
        "pack5:087"
      ],
      [
        12,
        20,
        "reading-table",
        "pack4:059"
      ],
      [
        21,
        14,
        "reading-bench",
        "pack4:058"
      ]
    ],
    "decor": [
      [
        11,
        8,
        "unlit-lantern"
      ],
      [
        18,
        17,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Shaded retail gallery",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 24,
          "z0": 3,
          "z1": 8
        },
        "target": [
          13,
          6
        ]
      },
      {
        "name": "Long western archive",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 4,
          "x1": 14,
          "z0": 13,
          "z1": 22
        },
        "target": [
          10,
          18
        ]
      },
      {
        "name": "Eastern reading retreat",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 16,
          "x1": 22,
          "z0": 13,
          "z1": 18
        },
        "target": [
          20,
          16
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front double entrance"
      ],
      [
        "sales-floor",
        "bookshelves",
        "west rear doorway"
      ],
      [
        "sales-floor",
        "reading-area",
        "east rear doorway"
      ],
      [
        "bookshelves",
        "reading-area",
        "cross archive doorway"
      ]
    ],
    "signature": "Forked rear archive and reading retreat, distinct long front shade ridge and perpendicular archive ridge; protected desert reading space."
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
export function getBuilderASession02(){return SPECS.map(build);}

// EN05 original cultural/commerce plans; exact D EN04 coordinate compiler retained.
const SPECS=[
  {
    "category": "bookshop",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 3,
    "title": "Moonbriar Seven-Gallery Folio Exchange",
    "extents": {
      "x": 68,
      "y": 11,
      "z": 62
    },
    "parts": [
      [
        24,
        2,
        39,
        15
      ],
      [
        5,
        12,
        27,
        25
      ],
      [
        36,
        12,
        60,
        22
      ],
      [
        23,
        22,
        42,
        36
      ],
      [
        9,
        34,
        29,
        48
      ],
      [
        36,
        34,
        63,
        46
      ],
      [
        23,
        46,
        43,
        58
      ],
      [
        23,
        25,
        27,
        34
      ],
      [
        36,
        22,
        42,
        34
      ],
      [
        26,
        36,
        40,
        47
      ]
    ],
    "partitions": [
      [
        "x",
        27,
        12,
        15,
        [
          13,
          14
        ]
      ],
      [
        "x",
        36,
        12,
        15,
        [
          13,
          14
        ]
      ],
      [
        "z",
        25,
        23,
        27,
        [
          24,
          25
        ]
      ],
      [
        "z",
        34,
        23,
        29,
        [
          25,
          26
        ]
      ],
      [
        "x",
        36,
        34,
        36,
        [
          35
        ]
      ],
      [
        "z",
        46,
        23,
        43,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        31,
        2
      ],
      [
        32,
        2
      ]
    ],
    "windows": [
      [
        26,
        2
      ],
      [
        37,
        2
      ],
      [
        24,
        7
      ],
      [
        39,
        7
      ],
      [
        5,
        16
      ],
      [
        5,
        22
      ],
      [
        12,
        25
      ],
      [
        60,
        16
      ],
      [
        48,
        22
      ],
      [
        23,
        29
      ],
      [
        42,
        29
      ],
      [
        9,
        39
      ],
      [
        9,
        45
      ],
      [
        16,
        48
      ],
      [
        63,
        39
      ],
      [
        63,
        43
      ],
      [
        49,
        46
      ],
      [
        23,
        53
      ],
      [
        43,
        52
      ],
      [
        30,
        58
      ],
      [
        37,
        58
      ]
    ],
    "posts": [
      [
        26,
        6
      ],
      [
        37,
        8
      ],
      [
        10,
        16
      ],
      [
        19,
        19
      ],
      [
        43,
        16
      ],
      [
        55,
        18
      ],
      [
        30,
        27
      ],
      [
        38,
        31
      ],
      [
        14,
        38
      ],
      [
        20,
        44
      ],
      [
        47,
        38
      ],
      [
        59,
        42
      ],
      [
        27,
        51
      ],
      [
        39,
        54
      ]
    ],
    "ridge": [
      [
        26,
        8,
        37,
        8
      ],
      [
        8,
        18,
        24,
        18
      ],
      [
        40,
        17,
        57,
        17
      ],
      [
        32,
        25,
        32,
        33
      ],
      [
        12,
        41,
        26,
        41
      ],
      [
        40,
        40,
        60,
        40
      ],
      [
        27,
        53,
        39,
        53
      ]
    ],
    "fixtures": [
      [
        28,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        12,
        19,
        "book-display",
        "pack5:087"
      ],
      [
        15,
        22,
        "bookshelf",
        "pack5:087"
      ],
      [
        50,
        19,
        "reading-bench",
        "pack4:058"
      ],
      [
        32,
        30,
        "reading-table",
        "pack4:059"
      ],
      [
        12,
        43,
        "archive-shelf",
        "pack5:087"
      ],
      [
        51,
        43,
        "copying-table",
        "pack4:059"
      ],
      [
        28,
        54,
        "folio-storage",
        "pack4:057"
      ],
      [
        36,
        51,
        "restoration-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        34,
        6,
        "unlit-lantern"
      ],
      [
        31,
        35,
        "unlit-lantern"
      ],
      [
        38,
        55,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Folio reception pavilion",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 25,
          "x1": 38,
          "z0": 3,
          "z1": 14
        },
        "target": [
          32,
          8
        ]
      },
      {
        "name": "West rare-book sales wing",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 6,
          "x1": 26,
          "z0": 13,
          "z1": 24
        },
        "target": [
          16,
          17
        ]
      },
      {
        "name": "East public reading wing",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 37,
          "x1": 59,
          "z0": 13,
          "z1": 21
        },
        "target": [
          48,
          17
        ]
      },
      {
        "name": "Central moonbriar reading gallery",
        "uses": [
          "central-gallery"
        ],
        "bounds": {
          "x0": 24,
          "x1": 41,
          "z0": 23,
          "z1": 35
        },
        "target": [
          34,
          28
        ]
      },
      {
        "name": "Western archive",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 10,
          "x1": 28,
          "z0": 35,
          "z1": 47
        },
        "target": [
          19,
          39
        ]
      },
      {
        "name": "Eastern copying wing",
        "uses": [
          "copying"
        ],
        "bounds": {
          "x0": 37,
          "x1": 62,
          "z0": 35,
          "z1": 45
        },
        "target": [
          51,
          39
        ]
      },
      {
        "name": "Rear conservation hall",
        "uses": [
          "conservation"
        ],
        "bounds": {
          "x0": 24,
          "x1": 42,
          "z0": 47,
          "z1": 57
        },
        "target": [
          33,
          53
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front twin doorway"
      ],
      [
        "sales-floor",
        "bookshelves",
        "west double doorway"
      ],
      [
        "sales-floor",
        "reading-area",
        "east double doorway"
      ],
      [
        "bookshelves",
        "central-gallery",
        "south covered passage"
      ],
      [
        "central-gallery",
        "archive",
        "west covered doorway"
      ],
      [
        "central-gallery",
        "copying",
        "east covered doorway"
      ],
      [
        "central-gallery",
        "conservation",
        "rear twin doorway"
      ]
    ],
    "signature": "Seven differently sized covered galleries connected by narrow offset galleries, with three separated lateral recesses and longitudinal rear conservation wing."
  },
  {
    "category": "jeweler",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Copperdune Keyhole Goldsmith",
    "extents": {
      "x": 32,
      "y": 10,
      "z": 34
    },
    "parts": [
      [
        8,
        2,
        23,
        12
      ],
      [
        3,
        9,
        11,
        23
      ],
      [
        20,
        12,
        28,
        26
      ],
      [
        9,
        20,
        22,
        29
      ],
      [
        10,
        12,
        20,
        16
      ]
    ],
    "partitions": [
      [
        "x",
        11,
        9,
        12,
        [
          10,
          11
        ]
      ],
      [
        "x",
        20,
        12,
        16,
        [
          14,
          15
        ]
      ],
      [
        "z",
        20,
        9,
        11,
        [
          10
        ]
      ],
      [
        "z",
        20,
        20,
        22,
        [
          21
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
        10,
        2
      ],
      [
        21,
        2
      ],
      [
        8,
        5
      ],
      [
        23,
        6
      ],
      [
        3,
        12
      ],
      [
        3,
        21
      ],
      [
        11,
        17
      ],
      [
        28,
        16
      ],
      [
        28,
        24
      ],
      [
        22,
        28
      ],
      [
        13,
        29
      ],
      [
        19,
        29
      ]
    ],
    "posts": [
      [
        10,
        5
      ],
      [
        21,
        8
      ],
      [
        6,
        13
      ],
      [
        8,
        18
      ],
      [
        24,
        16
      ],
      [
        25,
        23
      ],
      [
        12,
        24
      ],
      [
        19,
        26
      ]
    ],
    "ridge": [
      [
        10,
        7,
        21,
        7
      ],
      [
        6,
        11,
        6,
        21
      ],
      [
        24,
        14,
        24,
        24
      ],
      [
        12,
        25,
        20,
        25
      ]
    ],
    "fixtures": [
      [
        11,
        8,
        "jewelry-display",
        "pack5:087"
      ],
      [
        18,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        5,
        17,
        "workbench",
        "pack4:059"
      ],
      [
        23,
        20,
        "appraisal-table",
        "pack4:059"
      ],
      [
        13,
        26,
        "secure-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        16,
        6,
        "unlit-lantern"
      ],
      [
        18,
        24,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Shaded gem salon",
        "uses": [
          "sales-floor",
          "service-counter",
          "jewelry-display"
        ],
        "bounds": {
          "x0": 9,
          "x1": 22,
          "z0": 3,
          "z1": 11
        },
        "target": [
          15,
          7
        ]
      },
      {
        "name": "West metalworking wing",
        "uses": [
          "secure-workroom"
        ],
        "bounds": {
          "x0": 4,
          "x1": 10,
          "z0": 10,
          "z1": 22
        },
        "target": [
          7,
          16
        ]
      },
      {
        "name": "East appraisal wing",
        "uses": [
          "appraisal"
        ],
        "bounds": {
          "x0": 21,
          "x1": 27,
          "z0": 13,
          "z1": 25
        },
        "target": [
          24,
          19
        ]
      },
      {
        "name": "Rear secure stockroom",
        "uses": [
          "secure-storage"
        ],
        "bounds": {
          "x0": 10,
          "x1": 21,
          "z0": 21,
          "z1": 28
        },
        "target": [
          16,
          25
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front double door"
      ],
      [
        "sales-floor",
        "secure-workroom",
        "west double opening"
      ],
      [
        "sales-floor",
        "appraisal",
        "east double opening"
      ],
      [
        "secure-workroom",
        "secure-storage",
        "west stock doorway"
      ],
      [
        "appraisal",
        "secure-storage",
        "east stock doorway"
      ]
    ],
    "signature": "Keyhole-like asymmetrical salon with separated side working arms and a rear secure chamber embracing a true absent center recess."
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



export function getEn05Buildings(){return SPECS.map(build);}

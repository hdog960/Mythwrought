// Builder A S07 two original coordinate plans, inherited S06 compiler unchanged.
const SPECS=[
  {
    "category": "jeweler",
    "biome": "temperate",
    "size": "large",
    "variation": 3,
    "title": "Goldwillow Five-Court Gem Exchange",
    "extents": {
      "x": 91,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        3,
        5,
        22,
        24
      ],
      [
        23,
        14,
        30,
        19
      ],
      [
        31,
        3,
        50,
        32
      ],
      [
        51,
        24,
        58,
        29
      ],
      [
        59,
        15,
        83,
        43
      ],
      [
        31,
        33,
        40,
        40
      ],
      [
        21,
        41,
        40,
        57
      ],
      [
        64,
        44,
        70,
        50
      ],
      [
        58,
        51,
        77,
        61
      ]
    ],
    "partitions": [
      [
        "x",
        22,
        14,
        19,
        [
          16,
          17
        ]
      ],
      [
        "x",
        31,
        14,
        19,
        [
          16,
          17
        ]
      ],
      [
        "z",
        16,
        32,
        49,
        [
          39,
          40
        ]
      ],
      [
        "x",
        50,
        24,
        29,
        [
          26,
          27
        ]
      ],
      [
        "x",
        59,
        24,
        29,
        [
          26,
          27
        ]
      ],
      [
        "z",
        32,
        32,
        39,
        [
          35,
          36
        ]
      ],
      [
        "z",
        41,
        32,
        39,
        [
          35,
          36
        ]
      ],
      [
        "z",
        43,
        64,
        70,
        [
          66,
          67
        ]
      ],
      [
        "z",
        51,
        64,
        70,
        [
          66,
          67
        ]
      ],
      [
        "z",
        32,
        60,
        82,
        [
          69,
          70
        ]
      ]
    ],
    "entry": [
      [
        3,
        14
      ],
      [
        3,
        15
      ]
    ],
    "windows": [
      [
        3,
        9
      ],
      [
        3,
        21
      ],
      [
        7,
        5
      ],
      [
        18,
        5
      ],
      [
        8,
        24
      ],
      [
        18,
        24
      ],
      [
        31,
        7
      ],
      [
        39,
        3
      ],
      [
        46,
        3
      ],
      [
        50,
        8
      ],
      [
        50,
        20
      ],
      [
        31,
        26
      ],
      [
        45,
        32
      ],
      [
        21,
        46
      ],
      [
        21,
        53
      ],
      [
        28,
        57
      ],
      [
        37,
        57
      ],
      [
        40,
        48
      ],
      [
        59,
        19
      ],
      [
        66,
        15
      ],
      [
        77,
        15
      ],
      [
        83,
        20
      ],
      [
        83,
        38
      ],
      [
        76,
        43
      ],
      [
        58,
        54
      ],
      [
        63,
        61
      ],
      [
        73,
        61
      ],
      [
        77,
        55
      ]
    ],
    "posts": [
      [
        8,
        10
      ],
      [
        17,
        19
      ],
      [
        36,
        7
      ],
      [
        45,
        10
      ],
      [
        35,
        23
      ],
      [
        46,
        27
      ],
      [
        26,
        46
      ],
      [
        36,
        53
      ],
      [
        63,
        20
      ],
      [
        78,
        23
      ],
      [
        65,
        36
      ],
      [
        78,
        38
      ],
      [
        62,
        55
      ],
      [
        73,
        57
      ]
    ],
    "ridge": [
      [
        7,
        14,
        19,
        14
      ],
      [
        35,
        9,
        46,
        9
      ],
      [
        40,
        20,
        40,
        29
      ],
      [
        25,
        49,
        37,
        49
      ],
      [
        63,
        24,
        79,
        24
      ],
      [
        71,
        35,
        71,
        40
      ],
      [
        62,
        56,
        74,
        56
      ]
    ],
    "fixtures": [
      [
        8,
        15,
        "service-counter",
        "pack5:086"
      ],
      [
        16,
        9,
        "jewelry-display",
        "pack5:087"
      ],
      [
        36,
        11,
        "inspection-table",
        "pack4:059"
      ],
      [
        45,
        13,
        "display-case",
        "pack5:087"
      ],
      [
        36,
        25,
        "cutting-table",
        "pack4:059"
      ],
      [
        27,
        52,
        "secure-stock",
        "pack4:057"
      ],
      [
        65,
        25,
        "appraisal-table",
        "pack4:059"
      ],
      [
        78,
        29,
        "jewelry-display",
        "pack5:087"
      ],
      [
        65,
        38,
        "workbench",
        "pack4:059"
      ],
      [
        73,
        56,
        "secure-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        19,
        "unlit-lantern"
      ],
      [
        43,
        25,
        "unlit-lantern"
      ],
      [
        76,
        37,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West sales pavilion",
        "uses": [
          "sales-floor",
          "service-counter",
          "jewelry-display"
        ],
        "bounds": {
          "x0": 4,
          "x1": 21,
          "z0": 6,
          "z1": 23
        },
        "target": [
          12,
          14
        ]
      },
      {
        "name": "North appraisal gallery",
        "uses": [
          "appraisal"
        ],
        "bounds": {
          "x0": 32,
          "x1": 49,
          "z0": 4,
          "z1": 15
        },
        "target": [
          39,
          11
        ]
      },
      {
        "name": "Central cutting atelier",
        "uses": [
          "secure-workroom"
        ],
        "bounds": {
          "x0": 32,
          "x1": 49,
          "z0": 17,
          "z1": 31
        },
        "target": [
          39,
          25
        ]
      },
      {
        "name": "South guarded archive",
        "uses": [
          "secure-storage"
        ],
        "bounds": {
          "x0": 22,
          "x1": 39,
          "z0": 42,
          "z1": 56
        },
        "target": [
          31,
          49
        ]
      },
      {
        "name": "East exhibition pavilion",
        "uses": [
          "exhibition"
        ],
        "bounds": {
          "x0": 60,
          "x1": 82,
          "z0": 16,
          "z1": 31
        },
        "target": [
          70,
          25
        ]
      },
      {
        "name": "East finishing atelier",
        "uses": [
          "finishing"
        ],
        "bounds": {
          "x0": 60,
          "x1": 82,
          "z0": 33,
          "z1": 42
        },
        "target": [
          71,
          37
        ]
      },
      {
        "name": "Southeast secure reserve",
        "uses": [
          "reserve"
        ],
        "bounds": {
          "x0": 59,
          "x1": 76,
          "z0": 52,
          "z1": 60
        },
        "target": [
          67,
          56
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west double entry"
      ],
      [
        "sales-floor",
        "appraisal",
        "west bridge"
      ],
      [
        "appraisal",
        "secure-workroom",
        "central screen"
      ],
      [
        "secure-workroom",
        "secure-storage",
        "south passage"
      ],
      [
        "secure-workroom",
        "exhibition",
        "east bridge"
      ],
      [
        "exhibition",
        "finishing",
        "east screen"
      ],
      [
        "finishing",
        "reserve",
        "rear covered link"
      ]
    ],
    "signature": "Five offset masses enclosing true exterior recesses; private stock wings, independent north appraisal and east exhibition."
  },
  {
    "category": "bookshop",
    "biome": "mountain",
    "size": "medium",
    "variation": 4,
    "title": "Cragquill Zigzag Reading Lodge",
    "extents": {
      "x": 55,
      "y": 10,
      "z": 55
    },
    "parts": [
      [
        3,
        4,
        19,
        15
      ],
      [
        15,
        16,
        19,
        22
      ],
      [
        10,
        23,
        32,
        34
      ],
      [
        28,
        35,
        32,
        40
      ],
      [
        24,
        41,
        49,
        51
      ],
      [
        33,
        26,
        39,
        30
      ],
      [
        40,
        17,
        51,
        34
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        15,
        19,
        [
          16,
          17
        ]
      ],
      [
        "z",
        23,
        15,
        19,
        [
          16,
          17
        ]
      ],
      [
        "z",
        34,
        28,
        32,
        [
          29,
          30
        ]
      ],
      [
        "z",
        41,
        28,
        32,
        [
          29,
          30
        ]
      ],
      [
        "x",
        32,
        26,
        30,
        [
          27,
          28
        ]
      ],
      [
        "x",
        40,
        26,
        30,
        [
          27,
          28
        ]
      ],
      [
        "x",
        22,
        24,
        33,
        [
          28,
          29
        ]
      ]
    ],
    "entry": [
      [
        3,
        9
      ],
      [
        3,
        10
      ]
    ],
    "windows": [
      [
        3,
        6
      ],
      [
        3,
        13
      ],
      [
        7,
        4
      ],
      [
        15,
        4
      ],
      [
        8,
        15
      ],
      [
        19,
        9
      ],
      [
        10,
        26
      ],
      [
        10,
        31
      ],
      [
        15,
        34
      ],
      [
        24,
        23
      ],
      [
        32,
        24
      ],
      [
        24,
        45
      ],
      [
        24,
        49
      ],
      [
        34,
        51
      ],
      [
        46,
        51
      ],
      [
        49,
        45
      ],
      [
        40,
        20
      ],
      [
        45,
        17
      ],
      [
        51,
        23
      ],
      [
        51,
        31
      ],
      [
        45,
        34
      ]
    ],
    "posts": [
      [
        7,
        7
      ],
      [
        16,
        12
      ],
      [
        14,
        26
      ],
      [
        26,
        26
      ],
      [
        28,
        32
      ],
      [
        44,
        20
      ],
      [
        48,
        30
      ],
      [
        28,
        45
      ],
      [
        44,
        47
      ]
    ],
    "ridge": [
      [
        6,
        11,
        16,
        11
      ],
      [
        13,
        31,
        30,
        31
      ],
      [
        43,
        20,
        43,
        31
      ],
      [
        28,
        47,
        46,
        47
      ]
    ],
    "fixtures": [
      [
        7,
        10,
        "service-counter",
        "pack5:086"
      ],
      [
        13,
        8,
        "book-display",
        "pack5:087"
      ],
      [
        14,
        29,
        "bookshelf",
        "pack5:087"
      ],
      [
        26,
        30,
        "reading-table",
        "pack4:059"
      ],
      [
        43,
        25,
        "reading-bench",
        "pack4:058"
      ],
      [
        48,
        28,
        "copying-table",
        "pack4:059"
      ],
      [
        29,
        48,
        "archive-shelf",
        "pack5:087"
      ],
      [
        43,
        45,
        "archive-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        10,
        12,
        "unlit-lantern"
      ],
      [
        29,
        25,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Sheltered sales lodge",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 18,
          "z0": 5,
          "z1": 14
        },
        "target": [
          11,
          9
        ]
      },
      {
        "name": "West book stacks",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 11,
          "x1": 21,
          "z0": 24,
          "z1": 33
        },
        "target": [
          17,
          29
        ]
      },
      {
        "name": "Central reading gallery",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 23,
          "x1": 31,
          "z0": 24,
          "z1": 33
        },
        "target": [
          27,
          28
        ]
      },
      {
        "name": "Eastern copying lodge",
        "uses": [
          "copying"
        ],
        "bounds": {
          "x0": 41,
          "x1": 50,
          "z0": 18,
          "z1": 33
        },
        "target": [
          46,
          26
        ]
      },
      {
        "name": "Lower archival lodge",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 25,
          "x1": 48,
          "z0": 42,
          "z1": 50
        },
        "target": [
          36,
          46
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west double entry"
      ],
      [
        "sales-floor",
        "bookshelves",
        "north zigzag neck"
      ],
      [
        "bookshelves",
        "reading-area",
        "central screen"
      ],
      [
        "reading-area",
        "copying",
        "east covered link"
      ],
      [
        "reading-area",
        "archive",
        "south zigzag neck"
      ]
    ],
    "signature": "Long asymmetric zigzag of staggered mountain reading lodges with a perpendicular copying pavilion and independent archive."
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
export function getBuilderASession07(){return SPECS.map(build);}

// EN15 isolated original stepped provision and crescent assay architecture.
const SPECS=[
  {
    "category": "butcher",
    "biome": "temperate",
    "size": "medium",
    "variation": 3,
    "title": "Redwillow Stepped Provision Court",
    "extents": {
      "x": 60,
      "y": 10,
      "z": 54
    },
    "parts": [
      [
        4,
        4,
        24,
        18
      ],
      [
        24,
        12,
        38,
        23
      ],
      [
        31,
        23,
        38,
        43
      ],
      [
        11,
        32,
        31,
        43
      ],
      [
        38,
        34,
        55,
        49
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        12,
        18,
        [
          14,
          15
        ]
      ],
      [
        "z",
        23,
        31,
        38,
        [
          34,
          35
        ]
      ],
      [
        "x",
        31,
        32,
        43,
        [
          36,
          37
        ]
      ],
      [
        "x",
        38,
        34,
        43,
        [
          38,
          39
        ]
      ]
    ],
    "entry": [
      [
        12,
        4
      ],
      [
        13,
        4
      ]
    ],
    "windows": [
      [
        7,
        4
      ],
      [
        18,
        4
      ],
      [
        4,
        9
      ],
      [
        4,
        14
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
        24,
        7
      ],
      [
        28,
        12
      ],
      [
        35,
        12
      ],
      [
        38,
        16
      ],
      [
        27,
        23
      ],
      [
        38,
        27
      ],
      [
        31,
        26
      ],
      [
        11,
        35
      ],
      [
        11,
        40
      ],
      [
        17,
        32
      ],
      [
        23,
        32
      ],
      [
        16,
        43
      ],
      [
        24,
        43
      ],
      [
        35,
        43
      ],
      [
        43,
        34
      ],
      [
        49,
        34
      ],
      [
        55,
        38
      ],
      [
        55,
        45
      ],
      [
        44,
        49
      ],
      [
        51,
        49
      ],
      [
        38,
        46
      ]
    ],
    "posts": [
      [
        9,
        9
      ],
      [
        19,
        11
      ],
      [
        13,
        15
      ],
      [
        29,
        17
      ],
      [
        35,
        19
      ],
      [
        34,
        28
      ],
      [
        35,
        33
      ],
      [
        16,
        37
      ],
      [
        24,
        39
      ],
      [
        43,
        39
      ],
      [
        50,
        43
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        7,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        17,
        7,
        "provisions-display",
        "pack5:087"
      ],
      [
        29,
        19,
        "cutting-table",
        "pack4:059"
      ],
      [
        34,
        31,
        "preparation-table",
        "pack4:059"
      ],
      [
        18,
        35,
        "storage",
        "pack4:057"
      ],
      [
        45,
        43,
        "service-bench",
        "pack4:058"
      ],
      [
        51,
        45,
        "provisions-display",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        21,
        15,
        "unlit-lantern"
      ],
      [
        33,
        25,
        "unlit-lantern"
      ],
      [
        28,
        40,
        "unlit-lantern"
      ],
      [
        48,
        37,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front sales court",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 5,
          "x1": 23,
          "z1": 17
        },
        "target": [
          12,
          12
        ]
      },
      {
        "name": "Offset cutting chamber",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 25,
          "z0": 13,
          "x1": 37,
          "z1": 22
        },
        "target": [
          32,
          16
        ]
      },
      {
        "name": "Long preparation spine",
        "uses": [
          "preparation"
        ],
        "bounds": {
          "x0": 32,
          "z0": 24,
          "x1": 37,
          "z1": 42
        },
        "target": [
          36,
          30
        ]
      },
      {
        "name": "West cold storage court",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 12,
          "z0": 33,
          "x1": 30,
          "z1": 42
        },
        "target": [
          20,
          38
        ]
      },
      {
        "name": "Southeast provision hall",
        "uses": [
          "display",
          "service"
        ],
        "bounds": {
          "x0": 39,
          "z0": 35,
          "x1": 54,
          "z1": 48
        },
        "target": [
          46,
          39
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
        "butcher-workspace",
        "double portal"
      ],
      [
        "butcher-workspace",
        "preparation",
        "double portal"
      ],
      [
        "preparation",
        "cold-storage",
        "double portal"
      ],
      [
        "preparation",
        "display",
        "double portal"
      ]
    ],
    "signature": "A stepped eastward procession from a broad sales court to a narrow preparation spine splits into two uneven rear halls."
  },
  {
    "category": "jeweler",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 3,
    "title": "Lumenbough Crescent Assay Conservatory",
    "extents": {
      "x": 88,
      "y": 10,
      "z": 79
    },
    "parts": [
      [
        7,
        6,
        29,
        21
      ],
      [
        29,
        16,
        57,
        26
      ],
      [
        57,
        8,
        76,
        26
      ],
      [
        49,
        26,
        66,
        50
      ],
      [
        29,
        41,
        49,
        58
      ],
      [
        10,
        51,
        29,
        72
      ]
    ],
    "partitions": [
      [
        "x",
        29,
        16,
        21,
        [
          18,
          19
        ]
      ],
      [
        "x",
        57,
        16,
        26,
        [
          21,
          22
        ]
      ],
      [
        "z",
        26,
        49,
        66,
        [
          51,
          52
        ]
      ],
      [
        "x",
        49,
        41,
        50,
        [
          45,
          46
        ]
      ],
      [
        "x",
        29,
        51,
        58,
        [
          54,
          55
        ]
      ]
    ],
    "entry": [
      [
        15,
        6
      ],
      [
        16,
        6
      ]
    ],
    "windows": [
      [
        11,
        6
      ],
      [
        23,
        6
      ],
      [
        7,
        11
      ],
      [
        7,
        17
      ],
      [
        13,
        21
      ],
      [
        22,
        21
      ],
      [
        29,
        10
      ],
      [
        35,
        16
      ],
      [
        43,
        16
      ],
      [
        53,
        16
      ],
      [
        58,
        8
      ],
      [
        68,
        8
      ],
      [
        76,
        12
      ],
      [
        76,
        20
      ],
      [
        72,
        26
      ],
      [
        57,
        11
      ],
      [
        34,
        26
      ],
      [
        43,
        26
      ],
      [
        49,
        31
      ],
      [
        49,
        36
      ],
      [
        66,
        32
      ],
      [
        66,
        41
      ],
      [
        58,
        50
      ],
      [
        66,
        47
      ],
      [
        34,
        41
      ],
      [
        42,
        41
      ],
      [
        36,
        58
      ],
      [
        44,
        58
      ],
      [
        29,
        45
      ],
      [
        10,
        56
      ],
      [
        10,
        66
      ],
      [
        17,
        51
      ],
      [
        19,
        72
      ],
      [
        25,
        72
      ],
      [
        29,
        64
      ]
    ],
    "posts": [
      [
        13,
        12
      ],
      [
        23,
        15
      ],
      [
        33,
        21
      ],
      [
        42,
        21
      ],
      [
        52,
        20
      ],
      [
        62,
        15
      ],
      [
        70,
        20
      ],
      [
        54,
        31
      ],
      [
        60,
        39
      ],
      [
        55,
        46
      ],
      [
        36,
        47
      ],
      [
        43,
        52
      ],
      [
        15,
        58
      ],
      [
        23,
        63
      ],
      [
        17,
        68
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        12,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        24,
        18,
        "gem-display",
        "pack5:087"
      ],
      [
        38,
        19,
        "assay-table",
        "pack4:059"
      ],
      [
        53,
        23,
        "gem-display",
        "pack5:087"
      ],
      [
        65,
        12,
        "gem-display",
        "pack5:087"
      ],
      [
        72,
        23,
        "inspection-table",
        "pack4:059"
      ],
      [
        53,
        35,
        "workbench",
        "pack4:059"
      ],
      [
        62,
        46,
        "storage",
        "pack4:057"
      ],
      [
        33,
        54,
        "gem-display",
        "pack5:087"
      ],
      [
        44,
        47,
        "assay-table",
        "pack4:059"
      ],
      [
        14,
        64,
        "display",
        "pack5:087"
      ],
      [
        25,
        69,
        "service-bench",
        "pack4:058"
      ]
    ],
    "decor": [
      [
        20,
        10,
        "unlit-lantern"
      ],
      [
        45,
        23,
        "unlit-lantern"
      ],
      [
        68,
        17,
        "unlit-lantern"
      ],
      [
        57,
        42,
        "unlit-lantern"
      ],
      [
        39,
        55,
        "unlit-lantern"
      ],
      [
        20,
        57,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northwest public gem gallery",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "z0": 7,
          "x1": 28,
          "z1": 20
        },
        "target": [
          17,
          13
        ]
      },
      {
        "name": "Long appraisal gallery",
        "uses": [
          "appraisal"
        ],
        "bounds": {
          "x0": 30,
          "z0": 17,
          "x1": 56,
          "z1": 25
        },
        "target": [
          40,
          22
        ]
      },
      {
        "name": "Northeast inspection salon",
        "uses": [
          "jewelry-display",
          "inspection"
        ],
        "bounds": {
          "x0": 58,
          "z0": 9,
          "x1": 75,
          "z1": 25
        },
        "target": [
          67,
          19
        ]
      },
      {
        "name": "Eastern assay hall",
        "uses": [
          "secure-workroom",
          "workshop"
        ],
        "bounds": {
          "x0": 50,
          "z0": 27,
          "x1": 65,
          "z1": 49
        },
        "target": [
          57,
          35
        ]
      },
      {
        "name": "Inner vault gallery",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 30,
          "z0": 42,
          "x1": 48,
          "z1": 57
        },
        "target": [
          40,
          49
        ]
      },
      {
        "name": "Southwest private display hall",
        "uses": [
          "private-display"
        ],
        "bounds": {
          "x0": 11,
          "z0": 52,
          "x1": 28,
          "z1": 71
        },
        "target": [
          19,
          64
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
        "appraisal",
        "double portal"
      ],
      [
        "appraisal",
        "jewelry-display",
        "double portal"
      ],
      [
        "appraisal",
        "secure-workroom",
        "double portal"
      ],
      [
        "secure-workroom",
        "storage",
        "double portal"
      ],
      [
        "storage",
        "private-display",
        "double portal"
      ]
    ],
    "signature": "A six-room asymmetric crescent winds around a large exterior woodland recess, with two separated public and private gallery ends."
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










export function getEn15Buildings(){return SPECS.map(build);}

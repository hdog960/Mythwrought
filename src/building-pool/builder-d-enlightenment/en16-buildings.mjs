// EN16 original isolated architecture; retains the EN15 full-deck coordinate compiler unchanged.
const SPECS=[
  {
    "category": "tailor",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Silkshade Bent-Ribbon Drapery",
    "extents": {
      "x": 39,
      "y": 10,
      "z": 42
    },
    "parts": [
      [
        4,
        3,
        21,
        10
      ],
      [
        4,
        10,
        12,
        28
      ],
      [
        12,
        21,
        29,
        28
      ],
      [
        23,
        28,
        34,
        37
      ]
    ],
    "partitions": [
      [
        "z",
        10,
        4,
        12,
        [
          7,
          8
        ]
      ],
      [
        "x",
        12,
        21,
        28,
        [
          24,
          25
        ]
      ],
      [
        "z",
        28,
        23,
        29,
        [
          25,
          26
        ]
      ]
    ],
    "entry": [
      [
        14,
        3
      ],
      [
        15,
        3
      ]
    ],
    "windows": [
      [
        8,
        3
      ],
      [
        19,
        3
      ],
      [
        4,
        6
      ],
      [
        21,
        7
      ],
      [
        16,
        10
      ],
      [
        4,
        14
      ],
      [
        4,
        19
      ],
      [
        4,
        25
      ],
      [
        12,
        15
      ],
      [
        12,
        19
      ],
      [
        17,
        21
      ],
      [
        23,
        21
      ],
      [
        29,
        24
      ],
      [
        17,
        28
      ],
      [
        23,
        31
      ],
      [
        34,
        31
      ],
      [
        34,
        35
      ],
      [
        27,
        37
      ],
      [
        31,
        37
      ]
    ],
    "posts": [
      [
        10,
        6
      ],
      [
        18,
        6
      ],
      [
        7,
        16
      ],
      [
        9,
        25
      ],
      [
        18,
        24
      ],
      [
        27,
        24
      ],
      [
        27,
        32
      ],
      [
        31,
        34
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        6,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        17,
        8,
        "garment-display",
        "pack5:087"
      ],
      [
        10,
        14,
        "cutting-table",
        "pack4:059"
      ],
      [
        20,
        25,
        "fitting-bench",
        "pack4:058"
      ],
      [
        25,
        33,
        "cloth-display",
        "pack5:087"
      ],
      [
        32,
        35,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        5,
        "unlit-lantern"
      ],
      [
        6,
        22,
        "unlit-lantern"
      ],
      [
        15,
        25,
        "unlit-lantern"
      ],
      [
        30,
        30,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Shaded sales ribbon",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 4,
          "x1": 20,
          "z1": 9
        },
        "target": [
          12,
          7
        ]
      },
      {
        "name": "Narrow cutting wing",
        "uses": [
          "garment-display",
          "cutting"
        ],
        "bounds": {
          "x0": 5,
          "z0": 11,
          "x1": 11,
          "z1": 27
        },
        "target": [
          8,
          19
        ]
      },
      {
        "name": "Rear fitting gallery",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 13,
          "z0": 22,
          "x1": 28,
          "z1": 27
        },
        "target": [
          21,
          23
        ]
      },
      {
        "name": "Offset cloth store",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 24,
          "z0": 29,
          "x1": 33,
          "z1": 36
        },
        "target": [
          29,
          33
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
        "garment-display",
        "double portal"
      ],
      [
        "garment-display",
        "fitting-area",
        "double portal"
      ],
      [
        "fitting-area",
        "storage",
        "double portal"
      ]
    ],
    "signature": "A compact, asymmetric bent ribbon of four connected rooms curves around an absent-ground sun court, with a narrow west cutting spine and detached-looking southeast stock wing."
  },
  {
    "category": "jeweler",
    "biome": "temperate",
    "size": "medium",
    "variation": 3,
    "title": "Alderfacet Four-Branch Gem Hall",
    "extents": {
      "x": 59,
      "y": 10,
      "z": 58
    },
    "parts": [
      [
        11,
        3,
        28,
        15
      ],
      [
        20,
        15,
        37,
        38
      ],
      [
        37,
        21,
        54,
        32
      ],
      [
        30,
        38,
        47,
        52
      ],
      [
        5,
        25,
        20,
        36
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        20,
        28,
        [
          23,
          24
        ]
      ],
      [
        "x",
        37,
        21,
        32,
        [
          25,
          26
        ]
      ],
      [
        "z",
        38,
        30,
        37,
        [
          33,
          34
        ]
      ],
      [
        "x",
        20,
        25,
        36,
        [
          29,
          30
        ]
      ]
    ],
    "entry": [
      [
        18,
        3
      ],
      [
        19,
        3
      ]
    ],
    "windows": [
      [
        14,
        3
      ],
      [
        24,
        3
      ],
      [
        11,
        7
      ],
      [
        11,
        12
      ],
      [
        28,
        8
      ],
      [
        15,
        15
      ],
      [
        33,
        15
      ],
      [
        37,
        17
      ],
      [
        20,
        19
      ],
      [
        5,
        28
      ],
      [
        5,
        33
      ],
      [
        10,
        25
      ],
      [
        15,
        25
      ],
      [
        9,
        36
      ],
      [
        15,
        36
      ],
      [
        20,
        37
      ],
      [
        42,
        21
      ],
      [
        49,
        21
      ],
      [
        54,
        24
      ],
      [
        54,
        29
      ],
      [
        42,
        32
      ],
      [
        49,
        32
      ],
      [
        37,
        35
      ],
      [
        26,
        38
      ],
      [
        30,
        42
      ],
      [
        30,
        48
      ],
      [
        42,
        38
      ],
      [
        47,
        42
      ],
      [
        47,
        48
      ],
      [
        35,
        52
      ],
      [
        43,
        52
      ]
    ],
    "posts": [
      [
        15,
        8
      ],
      [
        24,
        10
      ],
      [
        24,
        20
      ],
      [
        33,
        20
      ],
      [
        26,
        28
      ],
      [
        33,
        34
      ],
      [
        42,
        25
      ],
      [
        49,
        28
      ],
      [
        9,
        29
      ],
      [
        15,
        32
      ],
      [
        34,
        44
      ],
      [
        42,
        47
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        14,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        25,
        12,
        "jewelry-display",
        "pack5:087"
      ],
      [
        29,
        23,
        "appraisal-table",
        "pack4:059"
      ],
      [
        32,
        30,
        "gem-display",
        "pack5:087"
      ],
      [
        40,
        24,
        "inspection-table",
        "pack4:059"
      ],
      [
        51,
        29,
        "display",
        "pack5:087"
      ],
      [
        8,
        31,
        "secure-workbench",
        "pack4:059"
      ],
      [
        17,
        34,
        "storage",
        "pack4:057"
      ],
      [
        34,
        49,
        "vault-storage",
        "pack4:057"
      ],
      [
        44,
        44,
        "private-display",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        21,
        7,
        "unlit-lantern"
      ],
      [
        22,
        33,
        "unlit-lantern"
      ],
      [
        46,
        23,
        "unlit-lantern"
      ],
      [
        12,
        27,
        "unlit-lantern"
      ],
      [
        39,
        49,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North sales pavilion",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 12,
          "z0": 4,
          "x1": 27,
          "z1": 14
        },
        "target": [
          19,
          10
        ]
      },
      {
        "name": "Central appraisal spine",
        "uses": [
          "appraisal"
        ],
        "bounds": {
          "x0": 21,
          "z0": 16,
          "x1": 36,
          "z1": 37
        },
        "target": [
          29,
          27
        ]
      },
      {
        "name": "East gem salon",
        "uses": [
          "jewelry-display"
        ],
        "bounds": {
          "x0": 38,
          "z0": 22,
          "x1": 53,
          "z1": 31
        },
        "target": [
          46,
          27
        ]
      },
      {
        "name": "South private vault",
        "uses": [
          "storage",
          "private-display"
        ],
        "bounds": {
          "x0": 31,
          "z0": 39,
          "x1": 46,
          "z1": 51
        },
        "target": [
          39,
          44
        ]
      },
      {
        "name": "West secure workroom",
        "uses": [
          "secure-workroom"
        ],
        "bounds": {
          "x0": 6,
          "z0": 26,
          "x1": 19,
          "z1": 35
        },
        "target": [
          13,
          31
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
        "storage",
        "double portal"
      ],
      [
        "appraisal",
        "secure-workroom",
        "double portal"
      ]
    ],
    "signature": "A tall central appraisal spine opens into four unequal offset pavilions, with independent west secure-workshop and southern vault approaches and three broad outdoor recesses."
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










export function getEn16Buildings(){return SPECS.map(build);}

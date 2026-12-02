// EN06 original regional commerce plans; exact EN05 coordinate compiler retained.
const SPECS=[
  {
    "category": "tailor",
    "biome": "mountain",
    "size": "medium",
    "variation": 3,
    "title": "Cragloom Switchback Clothiers",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 49
    },
    "parts": [
      [
        4,
        2,
        24,
        12
      ],
      [
        19,
        12,
        32,
        26
      ],
      [
        5,
        21,
        22,
        35
      ],
      [
        29,
        26,
        44,
        40
      ],
      [
        15,
        35,
        32,
        44
      ],
      [
        22,
        26,
        29,
        35
      ]
    ],
    "partitions": [
      [
        "z",
        12,
        19,
        24,
        [
          21,
          22
        ]
      ],
      [
        "x",
        22,
        21,
        26,
        [
          23,
          24
        ]
      ],
      [
        "x",
        29,
        26,
        35,
        [
          29,
          30
        ]
      ],
      [
        "z",
        35,
        15,
        29,
        [
          24,
          25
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
        7,
        2
      ],
      [
        21,
        2
      ],
      [
        4,
        6
      ],
      [
        24,
        6
      ],
      [
        8,
        12
      ],
      [
        32,
        16
      ],
      [
        32,
        23
      ],
      [
        5,
        25
      ],
      [
        5,
        32
      ],
      [
        11,
        35
      ],
      [
        44,
        30
      ],
      [
        44,
        37
      ],
      [
        36,
        40
      ],
      [
        15,
        39
      ],
      [
        32,
        42
      ],
      [
        23,
        44
      ]
    ],
    "posts": [
      [
        7,
        5
      ],
      [
        21,
        8
      ],
      [
        23,
        17
      ],
      [
        29,
        20
      ],
      [
        9,
        25
      ],
      [
        17,
        31
      ],
      [
        34,
        29
      ],
      [
        41,
        36
      ],
      [
        19,
        39
      ],
      [
        28,
        41
      ]
    ],
    "ridge": [
      [
        7,
        8,
        21,
        8
      ],
      [
        25,
        15,
        25,
        24
      ],
      [
        8,
        28,
        19,
        28
      ],
      [
        32,
        33,
        41,
        33
      ],
      [
        18,
        40,
        29,
        40
      ]
    ],
    "fixtures": [
      [
        10,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        17,
        7,
        "garment-display",
        "pack5:087"
      ],
      [
        25,
        20,
        "fitting-bench",
        "pack4:058"
      ],
      [
        9,
        30,
        "cutting-table",
        "pack4:059"
      ],
      [
        36,
        30,
        "loom-workbench",
        "pack4:059"
      ],
      [
        20,
        42,
        "cloth-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        16,
        9,
        "unlit-lantern"
      ],
      [
        26,
        31,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Passside garment gallery",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 5,
          "x1": 23,
          "z0": 3,
          "z1": 11
        },
        "target": [
          14,
          7
        ]
      },
      {
        "name": "Offset fitting gallery",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 23,
          "x1": 31,
          "z0": 13,
          "z1": 25
        },
        "target": [
          27,
          18
        ]
      },
      {
        "name": "West cutting chamber",
        "uses": [
          "cutting"
        ],
        "bounds": {
          "x0": 6,
          "x1": 21,
          "z0": 22,
          "z1": 34
        },
        "target": [
          14,
          28
        ]
      },
      {
        "name": "East loom chamber",
        "uses": [
          "weaving"
        ],
        "bounds": {
          "x0": 30,
          "x1": 43,
          "z0": 27,
          "z1": 39
        },
        "target": [
          36,
          34
        ]
      },
      {
        "name": "Rear cloth storage",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 16,
          "x1": 31,
          "z0": 36,
          "z1": 43
        },
        "target": [
          23,
          40
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front double doorway"
      ],
      [
        "sales-floor",
        "fitting-area",
        "offset double doorway"
      ],
      [
        "fitting-area",
        "cutting",
        "west opening"
      ],
      [
        "fitting-area",
        "weaving",
        "east gallery"
      ],
      [
        "cutting",
        "storage",
        "rear passage"
      ]
    ],
    "signature": "Five offset masses following a zigzag ridge, separated fitting, cutting and weaving rooms, and sheltered rear cloth chamber."
  },
  {
    "category": "butcher",
    "biome": "snow",
    "size": "large",
    "variation": 4,
    "title": "Frostharrow Four-Wing Provision Hall",
    "extents": {
      "x": 66,
      "y": 11,
      "z": 62
    },
    "parts": [
      [
        22,
        2,
        41,
        14
      ],
      [
        5,
        12,
        25,
        28
      ],
      [
        38,
        12,
        60,
        25
      ],
      [
        21,
        24,
        43,
        39
      ],
      [
        8,
        37,
        27,
        49
      ],
      [
        39,
        37,
        62,
        53
      ],
      [
        25,
        48,
        43,
        58
      ],
      [
        25,
        39,
        29,
        49
      ],
      [
        39,
        39,
        43,
        48
      ]
    ],
    "partitions": [
      [
        "x",
        25,
        12,
        14,
        [
          13
        ]
      ],
      [
        "x",
        38,
        12,
        14,
        [
          13
        ]
      ],
      [
        "z",
        28,
        21,
        25,
        [
          23,
          24
        ]
      ],
      [
        "z",
        25,
        38,
        43,
        [
          40,
          41
        ]
      ],
      [
        "z",
        37,
        21,
        27,
        [
          24,
          25
        ]
      ],
      [
        "z",
        37,
        39,
        43,
        [
          40,
          41
        ]
      ],
      [
        "z",
        48,
        25,
        43,
        [
          33,
          34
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
        24,
        2
      ],
      [
        39,
        2
      ],
      [
        22,
        7
      ],
      [
        41,
        7
      ],
      [
        5,
        16
      ],
      [
        5,
        24
      ],
      [
        13,
        28
      ],
      [
        60,
        16
      ],
      [
        60,
        23
      ],
      [
        49,
        25
      ],
      [
        21,
        33
      ],
      [
        43,
        32
      ],
      [
        8,
        41
      ],
      [
        8,
        46
      ],
      [
        15,
        49
      ],
      [
        62,
        43
      ],
      [
        62,
        49
      ],
      [
        51,
        53
      ],
      [
        25,
        55
      ],
      [
        43,
        55
      ],
      [
        31,
        58
      ],
      [
        39,
        58
      ]
    ],
    "posts": [
      [
        24,
        5
      ],
      [
        39,
        8
      ],
      [
        10,
        17
      ],
      [
        19,
        23
      ],
      [
        45,
        16
      ],
      [
        56,
        21
      ],
      [
        27,
        30
      ],
      [
        38,
        34
      ],
      [
        13,
        42
      ],
      [
        22,
        46
      ],
      [
        46,
        43
      ],
      [
        58,
        48
      ],
      [
        28,
        54
      ],
      [
        40,
        55
      ]
    ],
    "ridge": [
      [
        25,
        8,
        39,
        8
      ],
      [
        8,
        20,
        23,
        20
      ],
      [
        41,
        18,
        57,
        18
      ],
      [
        32,
        27,
        32,
        36
      ],
      [
        11,
        43,
        25,
        43
      ],
      [
        42,
        46,
        59,
        46
      ],
      [
        28,
        54,
        40,
        54
      ]
    ],
    "fixtures": [
      [
        26,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        36,
        6,
        "meat-display",
        "pack5:087"
      ],
      [
        12,
        22,
        "cutting-table",
        "pack4:059"
      ],
      [
        51,
        20,
        "inspection-table",
        "pack4:059"
      ],
      [
        31,
        32,
        "sorting-table",
        "pack4:059"
      ],
      [
        12,
        45,
        "cold-stock",
        "pack4:057"
      ],
      [
        48,
        48,
        "cold-stock",
        "pack4:057"
      ],
      [
        35,
        55,
        "dispatch-counter",
        "pack5:086"
      ]
    ],
    "decor": [
      [
        35,
        9,
        "unlit-lantern"
      ],
      [
        34,
        35,
        "unlit-lantern"
      ],
      [
        39,
        56,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Winter provisions sales hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 23,
          "x1": 40,
          "z0": 3,
          "z1": 11
        },
        "target": [
          31,
          8
        ]
      },
      {
        "name": "West butcher workspace",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 6,
          "x1": 24,
          "z0": 15,
          "z1": 27
        },
        "target": [
          16,
          20
        ]
      },
      {
        "name": "East inspection hall",
        "uses": [
          "inspection"
        ],
        "bounds": {
          "x0": 39,
          "x1": 59,
          "z0": 15,
          "z1": 24
        },
        "target": [
          50,
          18
        ]
      },
      {
        "name": "Sorting and transfer gallery",
        "uses": [
          "sorting"
        ],
        "bounds": {
          "x0": 26,
          "x1": 37,
          "z0": 25,
          "z1": 38
        },
        "target": [
          33,
          30
        ]
      },
      {
        "name": "West sheltered cold storage",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 9,
          "x1": 26,
          "z0": 38,
          "z1": 48
        },
        "target": [
          17,
          44
        ]
      },
      {
        "name": "East reserve storage",
        "uses": [
          "reserve-storage"
        ],
        "bounds": {
          "x0": 40,
          "x1": 61,
          "z0": 38,
          "z1": 52
        },
        "target": [
          50,
          45
        ]
      },
      {
        "name": "Rear dispatch hall",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 26,
          "x1": 42,
          "z0": 49,
          "z1": 57
        },
        "target": [
          33,
          54
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front double doorway"
      ],
      [
        "sales-floor",
        "butcher-workspace",
        "west partition"
      ],
      [
        "sales-floor",
        "inspection",
        "east partition"
      ],
      [
        "butcher-workspace",
        "sorting",
        "west sorting doorway"
      ],
      [
        "inspection",
        "sorting",
        "east sorting doorway"
      ],
      [
        "sorting",
        "cold-storage",
        "west cold-store doorway"
      ],
      [
        "sorting",
        "reserve-storage",
        "east reserve doorway"
      ],
      [
        "sorting",
        "dispatch",
        "rear double doorway"
      ]
    ],
    "signature": "Four substantial lateral wings, separate cutting and inspection chambers, central covered transfer spine and rear dispatch pavilion with exterior recesses."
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




export function getEn06Buildings(){return SPECS.map(build);}

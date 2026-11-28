// Additive repair candidate for a protected provisional D wave1 original; no new ID.
// Preserve exact original plan from D405; only the inherited aperture defect is repaired.
import {buildMasterInstitution} from './session6-institutions.mjs';
import {validateBlueprint} from '../roadmap-4b/schema.mjs';
export const GREENWAKE_ORIGINAL_SOURCE=Object.freeze({ref:'a3ed511def857f612393b3bd2a7d32e91280ed44',path:'src/building-pool/roadmap-d/d1-original-institutions-wave1.mjs',blob:'3efe4f3897e400afc6c74337ea5fa141fd4cccdf',compilerBlob:'4a3bddd06d4d8d91f65279649c7545661c81729d',id:'r4:magical-research-institute:temperate:medium:01'});
export const GREENWAKE_ORIGINAL_PLAN=Object.freeze({
  "t": "magical-research-institute",
  "b": "temperate",
  "s": "medium",
  "variant": 1,
  "title": "Greenwake Split Orrery Research Hall",
  "dim": [
    65,
    19,
    63
  ],
  "r": [
    [
      28,
      35,
      1,
      58
    ],
    [
      5,
      29,
      10,
      28
    ],
    [
      34,
      59,
      9,
      29
    ],
    [
      7,
      29,
      38,
      55
    ],
    [
      34,
      57,
      39,
      57
    ],
    [
      18,
      46,
      27,
      43
    ]
  ],
  "discs": [
    [
      14,
      33,
      8,
      7
    ],
    [
      50,
      33,
      8,
      8
    ]
  ],
  "holes": [
    [
      14,
      33,
      1,
      1
    ]
  ],
  "e": [
    31,
    1
  ],
  "rooms": [
    [
      "research-hall",
      13,
      18
    ],
    [
      "secure-repository",
      49,
      17
    ],
    [
      "botanical-crystal-lab",
      14,
      48
    ],
    [
      "astral-mapping-chamber",
      48,
      48
    ],
    [
      "scriptorium",
      31,
      7
    ],
    [
      "observation-gallery",
      31,
      33
    ]
  ],
  "div": [
    [
      "x",
      28,
      10,
      26,
      18
    ],
    [
      "x",
      35,
      39,
      56,
      48
    ]
  ],
  "peak": [
    [
      13,
      18
    ],
    [
      49,
      17
    ],
    [
      14,
      48
    ],
    [
      48,
      48
    ],
    [
      31,
      7
    ],
    [
      31,
      33
    ]
  ],
  "roof": "greenwake-six-part-offset-orrery-hip-and-copper-ridges"
});
export function getGreenwakeApertureRepair(){
 const b=buildMasterInstitution(GREENWAKE_ORIGINAL_PLAN);
 const candidate={...b,provenance:{...b.provenance,milestone:'session13-inherited-repair',repairOf:GREENWAKE_ORIGINAL_SOURCE,originalPlanPreserved:true,notFinalArt:true}};
 validateBlueprint(candidate);return candidate;
}

# Staged Snow earthworks in New World

The development build carries the opt-in behind the loopback Alpha Preview `snow-earthworks=v1` flag. The New World button requests RPG seed `1184566856`, native v120, and Snow Village region `[0,-2]`. The six original source versions and certified turns are fixed for this trial. The usual random New World path continues through its established selection policy.

The unused-seed lease holds while the terrain planner reads untouched native ground. Admission hashes the nonempty plan and checks its prior materials against the original world. It writes the native profile with a version-2 pin, binds the authored-terrain descriptor, stores the complete immutable plan, and performs the first `openM2World` and `saveM2World` round trip. Startup and switching verify the same bytes against the profile pin without making a new offer. A missing or mismatched plan, a partial first save, or an existing seed refuses before changing the selection. The staged descriptor remains subject to the preview receipt guard.

## Before and after on the same seed and source pool

Both native arms used the same six approved versions, pool SHA-256 `a7ff05eba9ad9a944bd8c74fcc7f59dccf0d653126d7174e9eb955ab86e90b6a`, and the same v120 terrain. Shared native admission took 9.346 seconds. The stock arm used the ordinary survey and the staged arm used the exact-parcel terrain preflight.

| Arm | Native time after admission | Placements | Placement attempts | Manual terrain fixes | Next gate |
| --- | ---: | ---: | ---: | ---: | --- |
| Stock | 9.866 s | 0 | 0 | 0 | No valid house centers |
| Staged | 0.118 s | 0 | 0 | 0 | Non-bearing snowy needles at `[451,10,-1232]` |

The timing measures rejection. Neither arm reached mounted service verification or disconnected settlement recovery. The signed catalog delta is zero. The real staged admission independently refused at the same column in 10.048 seconds including native admission, with zero writes to the target slot and the original selected seed retained.

Exact setbacks and oriented footprints brought the engineering plan to 6,234 columns within the 8,192-column ceiling. The real envelope had zero dry layouts among 81 tested translations. Its best translation still contained 919 rejected footprint or road columns. A separate summed-area check of all individual positions in the same envelope found zero dry parcels for each of the six exact footprints. A different layout in this envelope cannot meet the current dry-bearing requirement merely by shuffling those footprints. The stock site needs a cleared, connected parcel envelope for these sources before placement and service qualification can continue.

## Save and regression evidence

A separate engineering fixture used normal native admission and Save with a 2,628-byte nonempty plan (`ea56405cf927e7fb33519ee4962456de0981df5ab56ea644b908bdbae93ea8c9`). A new native process reopened the exact primary, recovered the plan and a later player edit, and made no network requests. Its cold read took 9.503 seconds. The fixture verifies the persistence path. It does not qualify the refused settlement or stand in for an installed browser journey.

The focused 47-test suite and two additional legacy profile controls passed. The test suite checks missing or changed plan bytes, selection retention, the stock catalog-churn fixture, Snow-only terrain and sky identity, and the existing writer refusal. The v1369 seal lists 1,530 verified assets.

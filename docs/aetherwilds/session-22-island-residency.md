# Session 22 bounded local island face residency

Exact parent 46864ccf0cf5e283aacbace9d1d0847410d2dd78. Independent preview selector; one lattice site per request, overlap and budget guards, actual packed exposed-face descriptors with independent enumeration. Byte counts include Int32 face descriptor arrays and UTF-16 palette text only; exclude JS overhead, temporary arrays, GPU vertices and other owners. No global reservation, renderer, GPU allocation, eviction or actual shared height budget qualification. Transformed V8, not native ESM.

```json
{
  "checks": 21963,
  "faces": 7314,
  "bytes": 146724,
  "sites": [
    {
      "id": "-1,-8",
      "faces": 1321,
      "bytes": 26530
    },
    {
      "id": "6,-8",
      "faces": 2257,
      "bytes": 45248
    },
    {
      "id": "3,-6",
      "faces": 1885,
      "bytes": 37818
    },
    {
      "id": "0,-4",
      "faces": 1851,
      "bytes": 37128
    }
  ],
  "rejected": [
    {
      "id": "-1,-8",
      "reason": "site-reserved"
    },
    {
      "id": "-4,-1",
      "reason": "site-cap"
    }
  ]
}
```

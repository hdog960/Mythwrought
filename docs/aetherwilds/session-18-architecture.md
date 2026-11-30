# Session 18 architecture and census

Exact intake e7d8f5999887c27ddea48fb0cf894b7b745be629. Added 36 distinct geometry candidates: 24 surface and 12 aerial, six functional floor-plan families with physical service fixtures and clear approach cells. No service authority or placement implied. Historical catalog read from the draft's full additive source patches, module-scoped import/export transformation executed in V8, not native ESM. Initial expected census 25 ordinary per region was incorrect; corrected to 28 from source classification. Failed attempt excluded. Exact test result:

```json
{
  "checks": 42444,
  "cells": 41666,
  "walk": 12268,
  "stations": 222,
  "report": {
    "total": 246,
    "unique": 246,
    "duplicates": []
  },
  "census": [
    {
      "biome": "verdant-highlands",
      "ordinary": 28,
      "aerial": 4,
      "underground": 8,
      "skull": 0,
      "camp": 0
    },
    {
      "biome": "elderwood",
      "ordinary": 28,
      "aerial": 4,
      "underground": 8,
      "skull": 0,
      "camp": 0
    },
    {
      "biome": "fungal-expanse",
      "ordinary": 28,
      "aerial": 4,
      "underground": 8,
      "skull": 0,
      "camp": 0
    },
    {
      "biome": "dreadmire",
      "ordinary": 28,
      "aerial": 4,
      "underground": 8,
      "skull": 0,
      "camp": 0
    },
    {
      "biome": "prismatic-valley",
      "ordinary": 28,
      "aerial": 4,
      "underground": 8,
      "skull": 0,
      "camp": 0
    },
    {
      "biome": "golden-savannah",
      "ordinary": 28,
      "aerial": 4,
      "underground": 8,
      "skull": 3,
      "camp": 3
    }
  ]
}
```

Regional census distinguishes ordinary, aerial, underground, and Savannah skull/camp variants. Total 198 surface/island candidates including six special variants, 48 underground. No final quota acceptance. Continue natural placement, safe physical access, actual host-owned services and all mandatory gates.

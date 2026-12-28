/** Creator-approved exact roof support lineage. Frozen census remains unchanged. */
export const approvedArmorerRoofSuccessors=Object.freeze([
  {
    "canonicalId": "r3:armorer:temperate:small:2",
    "producerId": "r3a:armorer:temperate:small:2",
    "predecessor": "7e9a9db1124a8c8a632e2172f658154b047ed20637a6a1389aa6f46b33b1e5c6",
    "predecessorContractSha256": "d917053cd598f9a376026bb15de91f61d6c9d544cc32e73f9d49a00f654f39ef",
    "sourceVersion": "13e4186317bce019969f4e200b7650bb98fb1f1b9a07e9692a9fbb31f970d9a7",
    "placementContractSha256": "fd081542a1f30f6f0299f56c251f227dbe4105b97aa0b6fea0fcf1428f222f19",
    "approval": "Sentinel_a123a34ec9c8819184a3480c46d6ffc8",
    "proposalSha256": "31a0a97bcdacd1a76fb1c9932b3f3754524333696605985e7929ca93454e026c",
    "sourceRowsBefore": 2293,
    "sourceRowsAfter": 2295,
    "edits": [
      {
        "module": "support-pier-01",
        "index": 83,
        "before": null,
        "after": [
          0,
          10,
          18,
          "pack2:013"
        ]
      },
      {
        "module": "support-pier-01",
        "index": 84,
        "before": null,
        "after": [
          18,
          10,
          18,
          "pack2:013"
        ]
      },
      {
        "module": "roof-purlin-01",
        "index": 0,
        "before": [
          8,
          11,
          3,
          "pack2:015"
        ],
        "after": [
          8,
          11,
          3,
          "pack2:013"
        ]
      },
      {
        "module": "roof-purlin-01",
        "index": 6,
        "before": [
          8,
          11,
          7,
          "pack2:015"
        ],
        "after": [
          8,
          11,
          7,
          "pack2:013"
        ]
      },
      {
        "module": "roof-purlin-01",
        "index": 12,
        "before": [
          8,
          11,
          11,
          "pack2:015"
        ],
        "after": [
          8,
          11,
          11,
          "pack2:013"
        ]
      },
      {
        "module": "roof-purlin-01",
        "index": 18,
        "before": [
          8,
          11,
          15,
          "pack2:015"
        ],
        "after": [
          8,
          11,
          15,
          "pack2:013"
        ]
      },
      {
        "module": "roof-purlin-01",
        "index": 24,
        "before": [
          8,
          12,
          19,
          "pack2:015"
        ],
        "after": [
          8,
          12,
          19,
          "pack2:013"
        ]
      }
    ]
  }
].map(row=>Object.freeze({...row,edits:Object.freeze(row.edits.map(e=>Object.freeze(e)))})));
export const approvedArmorerRoofSuccessor=id=>approvedArmorerRoofSuccessors.find(s=>s.canonicalId===id);

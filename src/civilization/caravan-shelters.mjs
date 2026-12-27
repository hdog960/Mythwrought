// Covered runs for individual authored pens in the frozen turn. Each row
// is [x, firstZ, lastZ, roofY, roofAsset]. Missing positions remain uncovered.
function stockPens(policy, groups) {
  const columnsByPen = groups.map(rows => rows.flatMap(([x,start,end,height,asset]) =>
    Array.from({length:end-start+1},(_,i)=>[x,start+i,height,asset,0])));
  return {...policy, settlement:'town', turns:0, floor:3, columnsByPen, columns:columnsByPen.flat()};
}

export const caravanShelters = [
  stockPens({
    canonicalId: "r1:stable:snow:large:001",
    sourceVersion: "2421f87dd25ab7aec72eb7c7068bd14bc15da16200b15f3a55a499225894065f",
    placementContractSha256: "b6eb45500665ecbd14975919cc36c73ba4267bea8b97d25d3467c68a940dc475",
    label: "Frostrein Five-Court Winter Stable",
    linkedPenAisle: "tack-spine",
    penNames: ["stall-hall"],
    penRoutes: [["stall-hall"]],
  }, [
    [
      [6,16,30,7,"pack3:025"],
      [7,16,27,7,"pack3:025"],
      [7,29,30,7,"pack3:025"],
      [8,16,30,7,"pack3:025"],
      [9,16,30,7,"pack3:025"],
      [10,16,19,7,"pack3:025"],
      [10,21,30,7,"pack3:025"],
      [11,16,30,7,"pack3:025"],
      [12,16,30,7,"pack3:025"],
      [13,16,30,7,"pack3:025"],
      [14,16,30,7,"pack3:025"],
      [15,16,30,7,"pack3:025"],
      [16,16,30,7,"pack3:025"],
      [17,16,30,7,"pack3:025"],
      [18,16,30,7,"pack3:025"],
      [19,16,30,7,"pack3:025"],
      [20,16,27,7,"pack3:025"],
      [20,29,30,7,"pack3:025"],
      [21,16,30,7,"pack3:025"],
      [22,16,30,7,"pack3:025"],
      [23,16,30,7,"pack3:025"],
      [24,16,30,7,"pack3:025"],
    ],
  ]),
];

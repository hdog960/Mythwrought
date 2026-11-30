// Reconstruct S25 commercial choice list from unchanged S24 source and the recorded specialist choice; no new placement or requalification.
export function session26FixtureChoices(bp,record){
 if(record.id!==bp.id)throw Error('identity mismatch');
 const choices=bp.voxels.filter(v=>v.material.startsWith('pack5:')).map(v=>{
  const at=[v.x,v.y,v.z],ref=v.material;
  if(ref==='pack5:089'||ref==='pack5:090'){
   const s=record.specialist;if(s.id!==ref||s.at.join(',')!==at.join(','))throw Error('specialist anchor mismatch');
   return {at,ref,variant:s.variant,rotation:s.rotation};
  }
  const variant=ref==='pack5:086'?'ledger-service':ref==='pack5:087'?(v.role==='bread-display'?'stepped-market-tray':'curio-arcade'):null;
  if(!variant)throw Error('unrecognized qualified family');
  return {at,ref,variant,rotation:0};
 });
 if(choices.length!==record.pack5Placed)throw Error('prior placement count mismatch');
 return choices;
}

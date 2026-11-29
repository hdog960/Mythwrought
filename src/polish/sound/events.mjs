// Isolated SFX event boundary: host owns IDs, material resolution and confirmation.
const kinds = new Set(['break','place','footstep','denied','interaction']);
const materials = new Set(['stone','soil','wood','snow','neutral']);
const blocked = new Set(['Placement space occupied','Cannot place inside the player',
  'Outside editable height','No free space for placement']);
const validId = id => typeof id === 'string' && /^[A-Za-z0-9:_-]{1,96}$/.test(id);
const position = p => Array.isArray(p) && p.length === 3 &&
  p.every(Number.isFinite) && p[1] >= -210 && p[1] <= 257 &&
  Math.abs(p[0]) <= Number.MAX_SAFE_INTEGER && Math.abs(p[2]) <= Number.MAX_SAFE_INTEGER;
const cell = p => position(p) && p.every(Number.isSafeInteger) && p[1] <= 256;
const center = p => [p[0]+.5,p[1]+.5,p[2]+.5];
export function createSoundEvent({id,kind,at,material='neutral',confirmed=false}={}) {
  if (confirmed !== true || !validId(id) || !kinds.has(kind) || !position(at)) return null;
  return Object.freeze({version:1,id,kind,at:Object.freeze([...at]),
    material:materials.has(material)?material:'neutral'});
}
// Exactly one cue per confirmed transaction, including multi-cell support removal.
// Failures are silent unless an explicit blocked cue is allowed by the host.
export function soundFromEdit({id,result,blockedCue=false,blockedCell,materialForBlock}={}) {
  if (result?.requiresRecovery) return null;
  if (result?.ok === true && ['mine','place'].includes(result.mode) && cell(result.cell)) {
    let material='neutral';
    try { material=materialForBlock?.(result.block)??'neutral'; } catch { /* fallback */ }
    return createSoundEvent({id,kind:result.mode==='mine'?'break':'place',
      at:center(result.cell),material,confirmed:true});
  }
  if (result?.ok === false && blockedCue === true && blocked.has(result.reason) && cell(blockedCell))
    return createSoundEvent({id,kind:'denied',at:center(blockedCell),confirmed:true});
  return null;
}

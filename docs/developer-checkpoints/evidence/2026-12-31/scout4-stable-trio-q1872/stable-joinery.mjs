import { BLOCK } from '../voxel.mjs';
import { saveFingerprint } from '../persistence.mjs';
import { trimPins } from './trim-pins.mjs';

const sources = new Map(trimPins.map(p => [p.version, p]));
const issued = new WeakSet();
const prefix = 'rebate-1/';
const coord = p => Array.isArray(p) && p.length === 3 && p.every(Number.isSafeInteger);
const fixed = boxes => Object.freeze(boxes.map(Object.freeze));

// Source SHA is the construction plan's authenticated version. Recheck the
// received content, exact complete window inventory and pose at the writer.
export function windowWriter(blueprint, plan) {
  const pin = sources.get(plan.sourceVersion);
  if (!pin && !blueprint?.windowJoinery) return null;
  if (!pin || blueprint?.id !== pin.id || plan.canonicalId !== pin.id ||
      plan.turns !== 0 || !coord(plan.origin) ||
      saveFingerprint(JSON.stringify(blueprint)) !== pin.fingerprint)
    throw Error('Window source or pose changed');
  const origin = [...plan.origin];
  const expected = new Map(pin.windows.map(([x,y,z], i) =>
    [[x+origin[0],y+origin[1],z+origin[2]].join(),i]));
  return row => {
    const index = expected.get(row.at.join());
    if (index === undefined && row.asset !== 'pack4:030') return row;
    if (index === undefined || row.asset !== 'pack4:030' || row.numericId !== 159 ||
        row.orientation !== pin.windows[index][3] || row.variant != null)
      throw Error('Wrong original pane');
    const result = {...row, variant:prefix + pin.version + '/' + origin.join() + '/' + index};
    issued.add(result);
    return result;
  };
}

export function trimRecord(row) {
  const value = row?.trimKey ?? row?.variant;
  if (typeof value !== 'string' || !value.startsWith(prefix)) return null;
  const [,version,offset,number] = value.split('/');
  const pin = sources.get(version), origin = offset?.split(',').map(Number);
  const index = Number(number), w = pin?.windows[index];
  if (!w || !coord(origin) || value !== prefix + version + '/' + origin.join() + '/' + index ||
      !coord(row.at) || !row.at.every((n,i) => n === origin[i]+w[i]) ||
      row.orientation !== w[3] || row.asset !== 'pack4:030' || row.numericId !== 159 || row.supportAt != null)
    throw Error('Foreign window trim record');
  return {pin, group:version+'/'+offset, index, value};
}

export function validateWindowGroups(rows) {
  const groups = new Map();
  for (const row of rows) {
    const spec = trimRecord(row);
    if (!spec) continue;
    const {group,index,pin} = spec;
    if (!groups.has(group)) groups.set(group,new Set(pin.windows.keys()));
    if (!groups.get(group).delete(index)) throw Error('Repeated window trim');
  }
  for (const missing of groups.values()) if (missing.size) throw Error('Incomplete window trim group');
}

// Keep the ordinary renderer variant null. The wire marker only specifies
// authenticated trim; all original Pack 4 streams remain in the same pose.
export function decodeWindow(raw, world, decode, restoring=false) {
  const spec = trimRecord(raw);
  if (!spec) return decode(raw);
  if (!restoring && !issued.has(raw)) throw Error('Window requires original source');
  const row = decode({...raw,variant:null});
  const [x,y,z] = row.at, odd = row.orientation%2;
  const backing = [[x,y-1,z],[x,y+1,z],...(odd ?
    [[x,y,z-1],[x,y,z+1]] : [[x-1,y,z],[x+1,y,z]])];
  const material = spec.pin.backing;
  const block = material === 'pack2:013' ? 59 : material === 'stone' ? BLOCK.STONE : BLOCK.WOOD;
  if (backing.some(p => world.get(...p) !== block)) throw Error('Missing original window backing');
  const trim = fixed([
    [0,0,.477,1,.045,.523], [0,.955,.477,1,1,.523],
    [0,.045,.477,.045,.955,.523], [.955,.045,.477,1,.955,.523]
  ].map(q => odd ? [q[2],q[1],q[0],q[5],q[4],q[3]] : q));
  const shape = {...row.shape};
  for (const k of ['visibleBoxes','collisionBoxes','selectionBoxes'])
    shape[k] = fixed([...shape[k],...trim]);
  return Object.freeze({...row,shape:Object.freeze(shape),trimKey:spec.value,
    sillFeet:trim,sillProfile:'full-rebate-v1',
    sillTint:Object.freeze(material === 'stone' ? [.57,.54,.49] : [.53,.35,.18]),
    supports:fixed([...row.supports,...backing])});
}

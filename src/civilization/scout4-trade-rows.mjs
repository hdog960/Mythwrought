export function scoutTradeRows(b, choices) {
  const by = new Map(choices.map(c => [c.at.join(), c]));
  const native = new Map(b.nativeMaterialOverrides?.map(c => [c.at.join(), c.asset]));
  return b.voxels.map(({x,y,z,material,kind:role,orientation,physicalVariant}) => {
    const at = [x,y,z], c = by.get(at.join()), asset = native.get(at.join()) ?? material;
    if (c && c.asset !== asset) throw Error('Mismatched fitted trade cell');
    const yaw = c?.orientation ?? orientation, variant = c?.variant ?? physicalVariant;
    return {at,asset,role,...(yaw !== undefined && {orientation:yaw}),...(variant !== undefined && {variant})};
  });
}

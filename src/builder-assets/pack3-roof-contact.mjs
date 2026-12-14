const sides = [[0, -1], [0, 1], [2, -1], [2, 1]];
const fieldsPerQuad = 54;

/** Mark shared underlay sides only between roof tiles in the same mesh section. */
export function touchingRoofUnderlays(entries, hasUnderlay) {
  const roofs = entries.filter(hasUnderlay);
  const cells = new Set(roofs.map(({ at }) => at.join(',')));
  const masks = new Map();
  for (const roof of roofs) {
    const mask = sides.reduce((result, [axis, direction], side) => {
      const neighbor = roof.at.map((coordinate, index) => coordinate + (index === axis ? direction : 0));
      return cells.has(neighbor.join(',')) ? result | (1 << side) : result;
    }, 0);
    if (mask) masks.set(roof, mask);
  }
  return masks;
}

/** Delete only complete quads concealed by the neighbor's full .125-cell underlay. */
export function removeHiddenRoofUnderlayFaces(vertices, mask) {
  const visible = [];
  for (let start = 0; start < vertices.length; start += fieldsPerQuad) {
    const hidden = sides.some(([axis, direction], side) => {
      if (!(mask & (1 << side))) return false;
      const edge = direction < 0 ? 0 : 1;
      const along = axis === 0 ? 2 : 0;
      for (let offset = start; offset < start + fieldsPerQuad; offset += 9) {
        if (vertices[offset + axis] !== edge || vertices[offset + 1] < 0 || vertices[offset + 1] > .125 ||
            vertices[offset + along] < 0 || vertices[offset + along] > 1) return false;
      }
      return true;
    });
    if (!hidden) visible.push(...vertices.subarray(start, start + fieldsPerQuad));
  }
  return new Float32Array(visible);
}

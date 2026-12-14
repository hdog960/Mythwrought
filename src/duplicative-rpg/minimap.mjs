const COLORS = {
  void: [16, 23, 29],
  memory: [123, 114, 162],
  physical: [132, 189, 147],
  historicalActor: [127, 210, 245],
  player: [255, 223, 139]
};

export const MAX_MAP_SIDE = 256;

export class TemporalMinimap {
  #canvas;
  #context;
  #image;
  #background;
  #actorPixels;
  #left;
  #top;
  #scale = 1;

  constructor(canvas) {
    this.#canvas = canvas;
    this.#context = canvas.getContext('2d', {alpha: false});
    if (!this.#context) throw new Error('Minimap unavailable');
  }

  paint(session, {dimension, centerX, centerZ, scale = 1} = {}) {
    const player = session.player;
    dimension ??= player.dimension;
    centerX ??= player.pose.x;
    centerZ ??= player.pose.z;
    const {width, height} = this.#canvas;
    if (width < 1 || height < 1 || width > MAX_MAP_SIDE || height > MAX_MAP_SIDE ||
        ![centerX, centerZ].every(Number.isFinite) || scale < 1 || scale > 2 ** 32 ||
        !Number.isInteger(Math.log2(scale))) throw new Error('Invalid temporal minimap viewport');
    if (!this.#image || width !== this.#image.width || height !== this.#image.height) {
      this.#image = this.#context.createImageData(width, height);
      this.#actorPixels = new Uint8Array(width * height);
      this.#background = null;
    }
    this.#scale = scale;
    this.#left = (Math.floor(centerX / scale) - Math.floor(width / 2)) * scale;
    this.#top = (Math.floor(centerZ / scale) - Math.floor(height / 2)) * scale;
    const { lifetime, discoveredColumns, materializedColumns } = session.statistics();
    const background = this.#background;
    if (background?.session !== session || background.dimension !== dimension || background.scale !== scale ||
        background.left !== this.#left || background.top !== this.#top || background.lifetime !== lifetime ||
        background.discoveredColumns !== discoveredColumns || background.materializedColumns !== materializedColumns) {
      const pixels = this.#image.data, area = scale * scale;
      for (let j = 0; j < height; j++) {
        for (let i = 0; i < width; i++) {
          const {historical, physical} = session.mapCoverage(dimension, this.#left + i * scale,
            this.#top + j * scale, scale);
          const seen = historical ? Math.max(.25, Math.sqrt(historical / area)) : 0;
          const now = historical ? physical / historical : 0;
          const offset = (j * width + i) * 4;
          for (let c = 0; c < 3; c++) pixels[offset + c] = COLORS.void[c] * (1 - seen) +
            seen * (COLORS.memory[c] * (1 - now) + COLORS.physical[c] * now);
          pixels[offset + 3] = 255;
        }
      }
      this.#background = { session, dimension, scale, left: this.#left, top: this.#top, lifetime, discoveredColumns, materializedColumns };
    }
    this.#context.putImageData(this.#image, 0, 0);
    this.#context.fillStyle = 'rgb(' + COLORS.historicalActor.join(',') + ')';
    this.#actorPixels.fill(0);
    session.visitEchoes(dimension, this.#left, this.#top, this.#left + width * scale,
      this.#top + height * scale, ({x, z}) => {
        const i = Math.floor((x - this.#left) / scale), j = Math.floor((z - this.#top) / scale);
        const pixel = j * width + i;
        if (i < 0 || j < 0 || i >= width || j >= height || this.#actorPixels[pixel]) return;
        this.#actorPixels[pixel] = 1;
        this.#context.fillRect(i, j, 1, 1);
      });
    if (dimension === player.dimension) {
      this.#context.fillStyle = 'rgb(' + COLORS.player.join(',') + ')';
      this.#marker(player.pose, 3);
    }
  }

  #marker({x, z}, size) {
    const dx = Math.floor((x - this.#left) / this.#scale);
    const dz = Math.floor((z - this.#top) / this.#scale);
    if (dx >= 0 && dx < this.#canvas.width && dz >= 0 && dz < this.#canvas.height)
      this.#context.fillRect(dx - (size >> 1), dz - (size >> 1), size, size);
  }
}

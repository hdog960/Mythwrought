// Optional sky-only appearance. Host retains all S0-S6 sampling and lighting.
const unit = n => Number.isFinite(n) && n >= 0 && n <= 1;
const rgb = v => Array.isArray(v) && v.length === 3 && Array.from(v).every(unit);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

// baseline = {atmosphere: S2 or S6 result, stars: S4 result, ...hostFields}.
// Never feed appearance colors into terrain/fog/cloud lighting. The existing
// sky pass alone may consume appearance; absence means use the baseline path.
export function composeTwilightStars(baseline, options = {}) {
  if (options?.enabled !== true) return baseline;
  const strength = options.strength ?? .65;
  const a = baseline?.atmosphere, s = baseline?.stars;
  if (!unit(strength) || strength === 0 || !a || !s ||
      !rgb(a.horizon) || !rgb(a.zenith) || !unit(a.twilight) ||
      !unit(a.daylight) || !Array.isArray(a.sunDirection) ||
      a.sunDirection.length !== 3 || !Array.from(a.sunDirection).every(v => Number.isFinite(v) && Math.abs(v) <= 1) ||
      !unit(s.starVisibility) || !Number.isFinite(s.twinkleAngle) ||
      !Number.isFinite(a.phaseMs) || a.phaseMs !== s.phaseMs ||
      (options.reducedMotion !== undefined && typeof options.reducedMotion !== 'boolean')) return baseline;
  const t = smooth(a.twilight) * strength;
  // The existing solar direction distinguishes dawn and dusk continuously.
  const dawn = (a.sunDirection[0] + 1) * .5;
  const warm = blend([1, .31, .22], [1, .63, .39], dawn);
  const violet = blend([.29, .19, .46], [.44, .32, .53], dawn);
  // Preserve biome palette identity by limiting the accent to a small blend.
  const horizon = blend(a.horizon, warm, .28 * t);
  const zenith = blend(a.zenith, violet, .22 * t);
  const visibility = s.starVisibility * (1 - .18 * strength * smooth(a.daylight));
  return {...baseline, appearance: {horizon, zenith, starVisibility: visibility,
    twinkleAmplitude: options.reducedMotion ? 0 : .12 * strength}};
}

// Reference for the proposed existing-pass modulation. Stable cell phase is
// injected by host; no additional clock, per-star state or random sampling.
export function starBrightness(appearance, twinkleAngle, cellPhase) {
  const v = appearance?.starVisibility, amp = appearance?.twinkleAmplitude;
  if (!unit(v) || !unit(amp) || amp > .12 || !Number.isFinite(twinkleAngle) ||
      !Number.isFinite(cellPhase)) return null;
  // Never make a star brighter than the host visibility ceiling.
  return v * (1 - amp * (.5 + .5 * Math.sin(twinkleAngle % (2 * Math.PI) + cellPhase % (2 * Math.PI))));
}

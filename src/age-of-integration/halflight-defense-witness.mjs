import { naturalFooting } from './frontier-route-owner.mjs';
import { hasHalflightCommission } from '../veilreach-expansion/frontier-commissions.mjs';
import { BELLFLOAT_SPECIES, surveyedFrontierFauna } from '../veilreach-expansion/mounted-surveyed-frontier-fauna.mjs';

const same = (a, b) => a?.length === 3 && b?.length === 3 && a.every((value, axis) => value === b[axis]);
const point = ({ x, feet, z }) => [x, feet, z];
const distance = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]));
const finitePoint = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const cues = new Set(['prepare-attack', 'strike']);

export function createHalflightDefenseWitness(world, resident) {
  const base = world.base ?? world;
  if (!hasHalflightCommission(base)) return null;
  const owner = surveyedFrontierFauna(world).find(row => row.species.id === BELLFLOAT_SPECIES);
  if (!owner?.territorialCombat) return null;
  const { perch, species } = owner;
  const inside = position => distance(position, perch) <= species.behavior.territory;
  let last = null, entered = false, challenge = null, proof = null;
  const reset = () => { last = null; entered = false; challenge = null; proof = null; };

  function sample(before, after, result, dt) {
    const from = point(before), to = point(after);
    if ((last && !same(last, from)) || result.jumped || result.windStart || !(dt > 0 && dt <= .05) ||
        Math.hypot(to[0] - from[0], to[2] - from[2]) > 5.5 * dt + .03 || Math.abs(to[1] - from[1]) > 1.05 ||
        !naturalFooting(world, base, after, resident, true)) {
      reset();
      return;
    }
    last = to;
    if (inside(to)) {
      if (before.onGround && !inside(from) && naturalFooting(world, base, before, resident)) {
        proof = null;
        entered = true;
        challenge = null;
      }
      return;
    }
    if (entered && challenge && after.onGround) {
      proof = { id: species.id, perch: [...perch], challenge, exit: [...to] };
      entered = false;
      challenge = null;
    } else if (entered && after.onGround) {
      entered = false;
    }
  }

  function observe(event) {
    if (!entered || !last || event?.source !== species.id || !same(event.perch, perch) ||
        !cues.has(event.cue) || typeof event.actorId !== 'string' || !event.actorId ||
        !finitePoint(event.observer) || !inside(event.observer) || distance(event.observer, last) > .1) return;
    if (!challenge || event.cue === 'strike') {
      challenge = { actorId: event.actorId, cue: event.cue, observer: [...event.observer] };
    }
  }

  function validate(saved) {
    if (saved?.id !== species.id || !same(saved.perch, perch) ||
        !finitePoint(saved.exit) || inside(saved.exit) || !finitePoint(saved.challenge?.observer) ||
        !inside(saved.challenge.observer) || !cues.has(saved.challenge.cue) ||
        typeof saved.challenge.actorId !== 'string' || !saved.challenge.actorId) return null;
    return { id: species.id, perch: [...perch], challenge: {
      actorId: saved.challenge.actorId, cue: saved.challenge.cue, observer: [...saved.challenge.observer],
    }, exit: [...saved.exit] };
  }
  return Object.freeze({ observe, sample, reset, validate, read: () => proof });
}

import {ColumnIndex, TemporalTerrain, crossedColumns} from './columns.mjs';
import {LifetimeRecording, LifetimeWriter} from './recording.mjs';
import {ActorSpatialIndex, ReplayQueue} from './replay.mjs';
import {event, frontierAchievementOperation, immutableJSON, pose, textId, tick} from './receipts.mjs';
import {DUPLICATIVE_RPG_MODE} from './game-mode.mjs';

export const MODE = DUPLICATIVE_RPG_MODE;
export const SAVE_SCHEMA = 1;
export const TICKS_PER_SECOND = 1000000;
const RESTORE = Symbol();

function identity(input) {
  if (!input || input.seed !== (input.seed | 0) || !textId(input.generator) ||
      !textId(input.dimension) || !tick(input.startTime))
    throw new Error('Invalid Duplicative RPG world identity');
  return Object.freeze({seed: input.seed, generator: input.generator, dimension: input.dimension,
    startTime: input.startTime, spawn: pose(input.spawn), profile: immutableJSON(input.profile ?? null)});
}

function makeActor(id, original) {
  return {id, dimension: original.dimension, pose: original.spawn, inventory: null, equipment: null};
}

function applySlots(actor, field, changes) {
  if (!changes.length) return;
  const state = actor[field] ??= new Map();
  for (const [slot, item] of changes) {
    if (item === null) state.delete(slot);
    else state.set(slot, item);
  }
}

export class DuplicativeSession {
  #identity;
  #ports;
  #terrain;
  #projection;
  #recordings;
  #writer;
  #clock = 0;
  #current;
  #actors;
  #index;
  #queue;
  #elapsed = 0;
  #bestBoss = new Map();
  #fastest = null;
  #canonicalRevisions = new Map();
  #fault = null;
  #busy = false;

  constructor(original, ports, {cacheColumns = 512, [RESTORE]: recovered} = {}) {
    const initial = identity(original);
    if (typeof ports?.openSource !== 'function' || typeof ports?.openProjection !== 'function')
      throw new Error('Canonical terrain and outcome ports are required');
    this.#identity = initial;
    this.#ports = ports;
    this.#recordings = recovered?.archive ?? [];
    for (const recording of this.#recordings) {
      this.#elapsed += recording.last;
      if (!tick(this.#elapsed)) throw new Error('Invalid total recorded time');
      for (const [boss, at] of recording.bossTimes)
        this.#bestBoss.set(boss, Math.min(this.#bestBoss.get(boss) ?? Infinity, at));
      if (recording.fastest !== null) this.#fastest = Math.min(this.#fastest ?? Infinity, recording.fastest);
    }
    this.#begin(new TemporalTerrain(dimension => ports.openSource(initial, dimension),
      recovered?.discovery ?? new ColumnIndex(), {cacheColumns}));
  }

  get original() { return this.#identity; }
  get player() { return {id: this.#current.id, dimension: this.#current.dimension, pose: this.#current.pose}; }
  get clock() { return this.#clock; }
  get fault() { return this.#fault; }
  get worldTime() { return this.#identity.startTime + this.#clock; }
  get cacheBytes() { return this.#terrain.cacheBytes; }

  view(dimension = this.#current.dimension) { return this.#terrain.view(dimension); }
  mapCoverage(dimension, x, z, scale = 1) { return this.#terrain.coverage(dimension, x, z, scale); }

  *echoes(dimension, minX, minZ, maxX, maxZ) {
    for (const actor of this.#index.within(dimension, minX, minZ, maxX, maxZ))
      yield {id: actor.id, dimension: actor.dimension, pose: actor.pose};
  }

  visitEchoes(dimension, minX, minZ, maxX, maxZ, visit) {
    this.#index.visit(dimension, minX, minZ, maxX, maxZ, visit);
  }

  actorState(id) {
    const actor = id === this.#current.id ? this.#current : this.#actors.get(id);
    return actor ? {dimension: actor.dimension, pose: actor.pose, inventory: new Map(actor.inventory),
      equipment: new Map(actor.equipment), ...(actor.quests && {quests: new Map(actor.quests)}),
      ...(actor.achievements && {achievements: new Set(actor.achievements)})} : null;
  }

  statistics() {
    return {
      lifetime: this.#current.id, historicalLives: this.#recordings.length,
      currentTime: this.#clock, totalTime: this.#elapsed + this.#clock,
      activeHistoricalLives: this.#index.size, fastestSuccessful: this.#fastest,
      bossTimes: Object.fromEntries(this.#bestBoss),
      discoveredColumns: this.#terrain.discoveredCount, materializedColumns: this.#terrain.materializedCount
    };
  }

  #begin(terrain) {
    const id = this.#recordings.length + 1;
    const projection = this.#ports.openProjection({identity: this.#identity, terrain, lifetime: id});
    if (typeof projection?.apply !== 'function') throw new Error('Invalid canonical outcome port');
    this.#queue = new ReplayQueue();
    this.#index = new ActorSpatialIndex();
    this.#actors = new Map();
    this.#clock = 0;
    this.#terrain = terrain;
    this.#projection = projection;
    this.#current = makeActor(id, this.#identity);
    this.#writer = new LifetimeWriter(id);
    this.#canonicalRevisions.clear();
    const {dimension, pose: spawn} = this.#current;
    this.#occupy(dimension, Math.floor(spawn.x), Math.floor(spawn.z));
    for (const record of this.#recordings) {
      const actor = makeActor(record.id, this.#identity);
      this.#actors.set(actor.id, actor);
      this.#index.insert(actor);
      this.#queue.add(actor, record.cursor());
    }
  }

  #occupy(dimension, x, z) {
    const columns = this.#terrain.occupy(dimension, x, z);
    if (columns.length) this.#projection.columns?.({dimension, columns});
  }

  #apply(actor, row, sequence, origin) {
    const historical = origin === 'historical';
    if (row.kind === 'move' || row.kind === 'arrive') {
      const dimension = row.kind === 'arrive' ? row.dimension : actor.dimension;
      if (row.kind === 'move') {
        if (Math.abs(row.pose.x - actor.pose.x) > 64 || Math.abs(row.pose.z - actor.pose.z) > 64)
          throw new Error('Movement receipt must contain accepted motion substeps; use arrival for a discontinuity');
        // Most physics samples remain in the same column. No stencil work or
        // traversal allocation is needed until an accepted boundary crossing.
        const x = Math.floor(row.pose.x), z = Math.floor(row.pose.z);
        const span = Math.abs(Math.floor(actor.pose.x) - x) + Math.abs(Math.floor(actor.pose.z) - z);
        if (span === 1) this.#occupy(dimension, x, z);
        else if (span > 1)
          for (const [x, z] of crossedColumns(actor.pose, row.pose)) this.#occupy(dimension, x, z);
      } else this.#occupy(dimension, Math.floor(row.pose.x), Math.floor(row.pose.z));
      if (historical) this.#index.move(actor, dimension, row.pose);
      else {
        actor.dimension = dimension;
        actor.pose = row.pose;
      }
      if (row.kind === 'arrive') this.#projection.transition?.(Object.freeze({
        eventId: actor.id + '/' + sequence, actor: actor.id, origin, at: row.at, dimension, pose: row.pose
      }));
    } else if (row.kind === 'death') {
      if (historical) {
        this.#projection.death?.(Object.freeze({eventId: actor.id + '/' + sequence, actor: actor.id,
          origin, at: row.at, dimension: actor.dimension, pose: actor.pose, cause: row.cause}));
        this.#index.remove(actor);
        this.#actors.delete(actor.id);
      }
    } else {
      const {receipt} = row;
      if (!historical && receipt.provenance) {
        const {ledger, revision} = receipt.provenance;
        const old = this.#canonicalRevisions.get(ledger) ?? 0;
        if (revision !== old+1) throw new Error('Canonical outcome sequence has a gap or duplicate');
        this.#canonicalRevisions.set(ledger, revision);
      }
      if (origin !== 'committed') {
        const result = this.#projection.apply(Object.freeze({eventId: actor.id + '/' + sequence, actor: actor.id,
          origin, at: row.at, dimension: actor.dimension, pose: actor.pose, receipt}));
        if (result !== true) throw new Error('Canonical outcome port did not acknowledge ' + receipt.operation);
      }
      applySlots(actor, 'inventory', receipt.inventory);
      applySlots(actor, 'equipment', receipt.equipment);
      if (receipt.domain === 'quest' && receipt.operation === 'quest-progress') {
        const {questId, progress} = receipt.outcome;
        const quests = actor.quests ??= new Map();
        quests.set(questId, progress);
      } else if (receipt.domain === 'quest' && receipt.operation === frontierAchievementOperation) {
        const achievements = actor.achievements ??= new Set();
        achievements.add(receipt.outcome.achievementId);
      }
      if (historical) return;
      const result = receipt.boss ? receipt : this.#ports.bossOutcome?.(receipt);
      if (!result) return;
      const previous = this.#bestBoss.get(result.boss) ?? Infinity;
      if (row.at < previous) this.#bestBoss.set(result.boss, row.at);
      if (result.success) this.#fastest = Math.min(this.#fastest ?? Infinity, row.at);
    }
  }

  #assertHealthy() {
    if (this.#fault) throw new Error('Replay is halted; recover from the last verified save', {cause: this.#fault});
    if (this.#busy) throw new Error('Reentrant temporal mutation');
  }

  #perform(operation) {
    this.#busy = true;
    try { return operation(); }
    catch (error) {
      this.#fault = error;
      throw error;
    } finally { this.#busy = false; }
  }

  #drain(at, eventBudget) {
    if (!tick(this.#identity.startTime + at) || !tick(this.#elapsed + at))
      throw new Error('Temporal clock exceeded its exact range');
    let processed = 0;
    while (this.#queue.next <= at && processed < eventBudget) {
      const entry = this.#queue.first, row = entry.cursor.read();
      this.#clock = row.at;
      this.#apply(entry.actor, row, entry.sequence, 'historical');
      this.#queue.step();
      processed++;
    }
    const reached = this.#queue.next > at;
    if (reached) this.#clock = at;
    return {at: this.#clock, processed, reached};
  }

  advanceTo(at, {eventBudget = Infinity} = {}) {
    this.#assertHealthy();
    if (!tick(at) || at < this.#clock || !(eventBudget === Infinity || tick(eventBudget) && eventBudget > 0))
      throw new Error('Invalid replay target or work budget');
    return this.#perform(() => this.#drain(at, eventBudget));
  }

  #accept(row, origin) {
    this.#assertHealthy();
    if (row.at < this.#clock) throw new Error('Current event predates the replay clock');
    return this.#perform(() => {
      this.#drain(row.at, Infinity);
      this.#apply(this.#current, row, this.#writer.count, origin);
      this.#writer.append(row);
    });
  }

  move(at, nextPose) {
    const row = event({at, kind: 'move', pose: nextPose});
    if (Math.abs(row.pose.x - this.#current.pose.x) > 64 || Math.abs(row.pose.z - this.#current.pose.z) > 64)
      throw new Error('Movement receipt must contain accepted motion substeps; use arrival for a discontinuity');
    return this.#accept(row, 'live');
  }

  arrive(at, dimension, nextPose) { return this.#accept(event({at, kind: 'arrive', dimension, pose: nextPose}), 'live'); }

  action(at, receipt, {committed = false} = {}) {
    return this.#accept(event({at, kind: 'action', receipt}), committed ? 'committed' : 'live');
  }

  // For externally committed canonical transactions, call this boundary before
  // the owner mutates the world so same-tick historical outcomes happen first.
  transact(at, commit) {
    this.#assertHealthy();
    if (!tick(at) || at < this.#clock || typeof commit !== 'function') throw new Error('Invalid owner transaction');
    return this.#perform(() => {
      this.#drain(at, Infinity);
      const accepted = commit();
      if (accepted === null) return false;
      const row = event({at, kind: 'action', receipt: accepted});
      this.#apply(this.#current, row, this.#writer.count, 'committed');
      this.#writer.append(row);
      return true;
    });
  }

  canonicalRevision(ledger) { return this.#canonicalRevisions.get(ledger) ?? 0; }

  // GI2 owner writes are asynchronous. Freeze simulation until the owner
  // settles the exact transaction or its same-attempt recovery. The host
  // persists the journal and mode checkpoint together at activation.
  async transactOwner(at, commit) {
    this.#assertHealthy();
    if (!tick(at) || at < this.#clock || typeof commit !== 'function') throw new Error('Invalid owner transaction');
    this.#busy = true;
    try {
      this.#drain(at, Infinity);
      const accepted = await commit();
      if (accepted === null) return false;
      const row = event({at, kind: 'action', receipt: accepted});
      this.#apply(this.#current, row, this.#writer.count, 'committed');
      this.#writer.append(row);
      return true;
    } catch (error) {
      this.#fault = error;
      throw error;
    } finally { this.#busy = false; }
  }

  die(at, cause) {
    this.#assertHealthy();
    const row = event({at, kind: 'death', cause});
    if (at < this.#clock || !tick(this.#elapsed + at)) throw new Error('Invalid completed lifetime time');
    this.#perform(() => {
      this.#drain(at, Infinity);
      this.#writer.append(row);
      this.#recordings.push(new LifetimeRecording(this.#writer.snapshot(), true, this.#ports.bossOutcome));
      this.#elapsed += at;
      this.#projection.dispose?.();
      this.#begin(this.#terrain.fork());
      this.#drain(0, Infinity);
    });
    return this.statistics();
  }

  checkpoint({afterLifetime = 0} = {}) {
    this.#assertHealthy();
    if (!tick(afterLifetime) || afterLifetime > this.#recordings.length) throw new Error('Invalid checkpoint window');
    // A budgeted drain can pause between two events at the same tick. Serialize
    // only complete tick boundaries so restoring cannot invent new discovery.
    if (this.#queue.next <= this.#clock) throw new Error('Complete the current replay tick before saving');
    return {
      state: {mode: MODE, schema: SAVE_SCHEMA, identity: this.#identity, clock: this.#clock,
        lives: this.#recordings.length, discovery: this.#terrain.discovery, active: this.#writer.snapshot()},
      recordings: this.#recordings.slice(afterLifetime).map(record => record.bytes())
    };
  }

  static restore(saved, ports, {cacheColumns = 512, consumeArchive = false} = {}) {
    const {state, recordings} = saved ?? {};
    if (state?.mode !== MODE || state.schema !== SAVE_SCHEMA || !Array.isArray(recordings) ||
        state.lives !== recordings.length || !tick(state.clock)) throw new Error('Unsupported temporal save');
    const active = new LifetimeRecording(state.active, false);
    if (active.id !== state.lives + 1 || active.last > state.clock) throw new Error('Invalid current lifetime');
    const archive = recordings.map((snapshot, index) => {
      const recording = new LifetimeRecording(snapshot, true, ports.bossOutcome, consumeArchive);
      if (recording.id !== index + 1) throw new Error('Missing or unordered completed lifetime');
      return recording;
    });
    const original = identity(state.identity);
    const discovery = ColumnIndex.restore(state.discovery);
    const session = new DuplicativeSession(original, ports, {cacheColumns, [RESTORE]: {archive,discovery}});
    session.#perform(() => {
      const cursor = active.cursor();
      let sequence = 0;
      for (let row; (row = cursor.read());) {
        session.#drain(row.at, Infinity);
        session.#apply(session.#current, row, sequence++, 'restore');
      }
      session.#writer = active.resumeWriter();
    });
    session.advanceTo(state.clock);
    return session;
  }
}

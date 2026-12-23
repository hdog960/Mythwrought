import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { recorderManualWindow as plan, recorderManualLimits } from './helpers/gameplay-recorder-manual-timing.mjs';

const recorderManualWindow = (requested, activated, requestCap) => plan(requested, activated, requestCap, recorderManualLimits);

test('startup test deadline matches the stock Recorder watchdog', async () => {
  const source = await readFile(new URL('../src/gameplay-recorder.mjs', import.meta.url), 'utf8');
  assert.equal(Number(source.match(/const ENCODER_TIMEOUT_MS=(\d+);/)?.[1]), recorderManualLimits.startupMs);
});

test('historical 4064 ms encoder activation keeps the genuine 3s manual target inside the existing request cap', () => {
  const result=recorderManualWindow(15812.3,19876.3,10000);
  assert.ok(result.ok);
  assert.equal(result.startupMs,4064);
  assert.ok(Math.abs(result.targetAtMs-23026.3)<.001);
  assert.ok(result.targetAtMs>20312.3);
  assert.ok(result.latestStopAtMs<25812.3);
  assert.equal(result.targetAtMs-result.activatedAtMs,3150);
});

test('manual scheduling preserves the active minimum and a trusted pointer lead before auto finish', () => {
  assert.deepEqual(recorderManualWindow(0,0,10000),
    {ok:true,activatedAtMs:0,startupMs:0,targetAtMs:3150,latestStopAtMs:4500});
  const near=recorderManualWindow(0,5999,10000);
  assert.equal(near.targetAtMs,9149);
  assert.equal(near.latestStopAtMs,9850);
  assert.equal(recorderManualWindow(0,5999,8500).reason,'no-feasible-active-window');
});

test('startup is bounded independently, with invalid timestamps refused', () => {
  assert.equal(recorderManualWindow(0,6000,10000).reason,'startup-expired');
  assert.equal(recorderManualWindow(1,0,10000).reason,'invalid-clock');
  assert.equal(recorderManualWindow(0,Infinity,10000).reason,'invalid-clock');
});

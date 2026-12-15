import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { summarizeCanvasReadback } from '../../../../../tests/helpers/gameplay-recorder-canvas-readback.mjs';

const [baselineDirectory = fileURLToPath(new URL('../recorder-v1252-ci-graphics/', import.meta.url)),
  alternateDirectory = fileURLToPath(new URL('./', import.meta.url))] = process.argv.slice(2);

const cases = [
  {
    directory: baselineDirectory,
    run: 49430336622,
    head: '660abb1b986ff1f0b7b09d62158bbc5b097a1ce9',
    proof: '1094bbc186b91ecf27c15e66549432464d6d9fef95594e06982a497320ebe803',
    trace: 'ecdbbce1ef6e2795de5d88b3c57ac514da2a931638ab79af59ac300a085c7156',
    transfer: 'SharedImageStub::OnCopyToGpuMemoryBuffer',
  },
  {
    directory: alternateDirectory,
    run: 49431852278,
    head: '3fd63f2ed998f5cfbe6fcba3a5867a592b6be506',
    proof: '0d928144eb0d8cffe2e4902aa456add09ab86f2d44c5a99dce8ece3f8ddd8ae0',
    trace: '80dc14779cfc80a2e0e689a7b1e96bfda5ffb3175cdaf8d0eb497ce095aa7f79',
    transfer: 'RasterDecoderImpl::DoReadbackYUVImagePixelsINTERNAL',
  },
];

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const milliseconds = microseconds => microseconds / 1000;

function summarizeSamples(microseconds) {
  const sorted = [...microseconds].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  assert.ok(middle > 0);
  const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return { count: sorted.length, minMs: milliseconds(sorted[0]),
    medianMs: milliseconds(median), maxMs: milliseconds(sorted.at(-1)) };
}

async function compareRun(input) {
  const proofBytes = await readFile(resolve(input.directory, 'original-video-proof.json'));
  const tracePath = resolve(input.directory, 'original-video-startup-trace.json');
  const traceBytes = await readFile(tracePath).catch(async error => {
    if (error.code !== 'ENOENT') throw error;
    return gunzipSync(await readFile(tracePath + '.gz'));
  });
  assert.equal(sha256(proofBytes), input.proof);
  assert.equal(sha256(traceBytes), input.trace);
  const proof = JSON.parse(proofBytes);
  assert.equal(proof.sourceHead, input.head);
  assert.equal(proof.status, 'INCOMPLETE');
  assert.equal(proof.clips.length, 0);
  assert.equal(proof.recorderSha256, 'dfca4dd953382bdf4fcbf99e338837e65c0191d1f0d08afd630a570032895bb6');
  assert.deepEqual([proof.browser, proof.graphicsMode, proof.requestedFramesPerSecond, proof.captureSeconds, proof.byteLimit],
    ['145.0.7632.6', 'forced-swiftshader', 24, 20, 25165824]);
  const { traceEvents } = JSON.parse(traceBytes);
  const prefix = 'mythwrought-recorder-startup:';
  const byTime = (a, b) => a.ts - b.ts;
  const request = traceEvents.find(event => event.name === prefix + 'trusted-rec');
  assert.ok(request);
  const offset = event => milliseconds(event.ts - request.ts);
  const renderer = name => traceEvents.filter(event =>
    event.name === name && event.pid === request.pid && event.ts >= request.ts).sort(byTime);
  const { fps, width, height } = proof.manualRecorderStartupTrace.pageTimeline.events
    .find(({ name }) => name === 'capture-stream-call');
  assert.deepEqual([fps, width, height], [24, 596, 369]);
  const [firstGpuTransfer, ...remainingTransfers] = traceEvents.filter(event =>
    event.name === input.transfer && event.pid !== request.pid && event.ph === 'X' &&
    event.ts >= request.ts && Number.isFinite(event.dur)).sort(byTime);
  assert.ok(remainingTransfers.every(event => event.pid === firstGpuTransfer.pid && event.tid === firstGpuTransfer.tid));
  const deliveries = renderer('VideoTrackAdapter::DeliverFrameOnVideoTaskRunner').filter(event => event.ph === 'X');
  const readback = summarizeCanvasReadback(traceEvents, request);
  assert.deepEqual(readback, proof.manualRecorderStartupTrace.canvasReadback);
  const observe = (name, accepts = () => true) => renderer(name)
    .filter(event => (event.ph === 'X' || event.ph === 'B') && accepts(event.args ?? {})).length;
  const bitmap = 'StaticBitmapImageToVideoFrameCopier::Convert';
  const path = {
    directCanvas: observe('HTMLCanvasElement::NotifyListenersCanvasChanged', args => args.one_copy_canvas_capture === true),
    acceleratedBitmap: observe(bitmap, args => args.accelerated_frame_pool_copy === true),
    fallbackBitmap: observe(bitmap, args => args.accelerated_frame_pool_copy === false),
    yuvReadback: observe('RasterImplementation::ReadbackYUVPixelsAsync'),
    argbReadback: observe('RasterImplementation::ReadbackARGBPixelsAsync'),
  };
  const timing = proof.manualCaptureTiming;
  const availableActive = timing.latestStopAtMs - timing.activatedAtMs;
  return {
    run: input.run, head: input.head, proofSha256: input.proof, traceSha256: input.trace,
    browser: proof.browser, renderer: proof.graphicsRenderer, canvas: [width, height],
    featureSwitches: proof.readbackExperiment?.featureSwitches ?? null,
    canvasTransferPath: path,
    rendererFramePoolCalls: readback.copyCalls, rendererCompletedFramePoolFlows: readback.completed.length,
    firstCanvasNotificationMs: offset(renderer('HTMLCanvasElement::NotifyListenersCanvasChanged')[0]),
    firstGpuTransfer: {
      operation: firstGpuTransfer.name, startMs: offset(firstGpuTransfer),
      completedMs: milliseconds(firstGpuTransfer.ts + firstGpuTransfer.dur - request.ts),
      elapsedMs: milliseconds(firstGpuTransfer.dur), threadCpuMs: milliseconds(firstGpuTransfer.tdur),
    },
    firstDeliveryMs: offset(deliveries[0]),
    firstEncodeMs: offset(renderer('Encoder::StartFrameEncode')[0]),
    nativeStartMs: offset(renderer(prefix + 'native-start-event')[0]),
    remainingGpuTransfers: summarizeSamples(remainingTransfers.map(event => event.dur)),
    deliveredFrames: deliveries.length,
    deliveryIntervals: summarizeSamples(deliveries.slice(1).map((frame, i) => frame.ts - deliveries[i].ts)),
    maximumAvailableActiveMs: +availableActive.toFixed(3),
    minimumActiveMs: timing.minimumActiveMs, activeShortfallMs: +(timing.minimumActiveMs - availableActive).toFixed(3),
    clips: proof.clips.length, outcome: proof.status, canonicalSaveChecked: proof.canonicalSchema1SavePreserved,
  };
}

const [baseline, alternate] = await Promise.all(cases.map(compareRun));
assert.equal(baseline.canvasTransferPath.acceleratedBitmap, 24);
assert.equal(baseline.rendererFramePoolCalls, 24);
assert.equal(alternate.rendererFramePoolCalls, 0);
assert.deepEqual(alternate.canvasTransferPath, {
  directCanvas: 0, acceleratedBitmap: 0, fallbackBitmap: 12, yuvReadback: 15, argbReadback: 0,
});
assert.deepEqual(alternate.featureSwitches, [
  '--disable-features=AvoidUnnecessaryBeforeUnloadCheckSync,BoundaryEventDispatchTracksNodeRemoval,DestroyProfileOnBrowserClose,DialMediaRouteProvider,GlobalMediaControls,HttpsUpgrades,LensOverlay,MediaRouter,PaintHolding,ThirdPartyStoragePartitioning,Translate,AutoDeElevate,RenderDocument,OptimizationHints,GpuMemoryBufferReadbackFromTexture',
]);
console.log(JSON.stringify({ baseline, alternate }, null, 2));

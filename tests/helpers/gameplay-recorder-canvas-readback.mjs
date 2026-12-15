// Perfetto's process-scoped copy flows survive in Chromium's JSON trace as s/f events.
export function summarizeCanvasReadback(traceEvents, request) {
  if (!Number.isFinite(request?.ts) || !Number.isFinite(request.pid)) return null;
  const copies = traceEvents.filter(event=>event.cat==='media' && event.name==='CopyRGBATextureToVideoFrame' &&
    event.pid===request.pid && Number.isFinite(event.ts) && event.ts>=request.ts);
  const starts = new Map(), completed = [];
  let copyCalls = 0;
  for (const event of copies.toSorted((a,b)=>a.ts-b.ts)) {
    if (event.ph === 'X') copyCalls++;
    const id = event.id2?.local ?? event.id;
    if (typeof id !== 'string' && typeof id !== 'number') continue;
    if (event.ph === 's') starts.set(id, event.ts);
    if (event.ph !== 'f' || !starts.has(id)) continue;
    const start = starts.get(id);
    starts.delete(id);
    completed.push({ id, submittedMs: (start-request.ts)/1000, completedMs: (event.ts-request.ts)/1000,
      elapsedMs: (event.ts-start)/1000 });
  }
  return { copyCalls, completed, openFlows: [...starts].map(([id, timestamp]) =>
    ({ id, submittedMs: (timestamp-request.ts)/1000 })) };
}

export function summarizeCanvasTransferPath(traceEvents, request) {
  if (!Number.isFinite(request?.ts) || !Number.isFinite(request.pid)) return null;
  const path = { directCanvas: 0, acceleratedBitmap: 0, fallbackBitmap: 0,
    yuvReadback: 0, argbReadback: 0 };
  for (const event of traceEvents) {
    if (event.pid !== request.pid || !Number.isFinite(event.ts) || event.ts < request.ts ||
        (event.ph !== 'X' && event.ph !== 'B')) continue;
    switch (event.name) {
      case 'HTMLCanvasElement::NotifyListenersCanvasChanged':
        if (event.args?.one_copy_canvas_capture === true) path.directCanvas++;
        break;
      case 'StaticBitmapImageToVideoFrameCopier::Convert':
        if (event.args?.accelerated_frame_pool_copy === true) path.acceleratedBitmap++;
        if (event.args?.accelerated_frame_pool_copy === false) path.fallbackBitmap++;
        break;
      case 'RasterImplementation::ReadbackYUVPixelsAsync':
        path.yuvReadback++;
        break;
      case 'RasterImplementation::ReadbackARGBPixelsAsync':
        path.argbReadback++;
        break;
    }
  }
  return path;
}

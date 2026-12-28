import assert from'node:assert/strict';import{createHash}from'node:crypto';
const sha=x=>createHash('sha256').update(x).digest('hex');
/** Same real CDP network cutoff as the stock paid-role boot. Not a JS override;
 * enforce offline transport before navigation and the browser network state after.
 * The actual completed document must come from the sealed service-worker cache. */
export async function navigateSealedOffline({context,page,custody,origin,htmlSha256}){
 const offline={offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1};await context.setOffline(true);const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',offline);custody.observeNavigation(origin+'/?alpha-preview');const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded',timeout:120000});assert(response?.fromServiceWorker()===true&&sha(await response.body())===htmlSha256,'Offline navigation did not use exact sealed service worker document');await cdp.send('Network.emulateNetworkConditions',offline);await cdp.send('Network.overrideNetworkState',offline);assert.equal(await page.evaluate(()=>navigator.onLine),false,'Chromium actual offline state not established');return {offlineTransport:true,serviceWorker:true,htmlSha256,navigatorOnline:false,documentURL:origin+'/?alpha-preview'};
}

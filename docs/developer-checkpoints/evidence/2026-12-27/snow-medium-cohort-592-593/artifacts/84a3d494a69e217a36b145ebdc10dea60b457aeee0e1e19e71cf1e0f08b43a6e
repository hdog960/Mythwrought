import {NATURAL_FRONTIER_GATEWAY} from '../world-ascension/aetherwilds-gateway.mjs';

// The reviewed private build supplies both values at packaging time. The
// regular shell ships neither. Never read these from the URL or browser storage.
export const privateV123Release = null;
export const privateV123ReleasePublicKey = null;
const kind='mythwrought.private-v123-stock-release.v1';
const bytes = new TextEncoder();
const hex = value => typeof value==='string'&&/^[a-f0-9]{128}$/.test(value) ?
  Uint8Array.from(value.match(/../g),pair=>parseInt(pair,16)):null;
export function privateV123ReleaseMessage({origin,release,seed,generator}){
  return JSON.stringify([kind,origin,release,seed,generator]);
}

/** Auth is compiled into exact shell assets; owner-only origin access stays at the host. */
export async function openPrivateV123Release({config,publicKey,origin,search,secure,documentRelease,moduleUrl,subtle=globalThis.crypto?.subtle}={}){
  if(!config||!publicKey||secure!==true||search!==''||!subtle)return null;
  try{
    const {origin:expectedOrigin,release,seed,generator,signature}=config;
    const url=new URL(expectedOrigin),module=new URL(moduleUrl);
    if(url.protocol!=='https:'||url.origin!==expectedOrigin||origin!==expectedOrigin||
      ['localhost','127.0.0.1','[::1]'].includes(url.hostname)||
      !/^20\d{6}-alpha-private-v123-[a-z0-9-]{1,50}$/.test(release)||documentRelease!==release||
      module.origin!==origin||module.pathname!=='/src/main.mjs'||module.hash||module.username||module.password||module.search!==('?mw-release='+release)||
      seed!==NATURAL_FRONTIER_GATEWAY.seed||generator!==NATURAL_FRONTIER_GATEWAY.generator)return null;
    const proof=hex(signature);
    if(!proof||publicKey.kty!=='OKP'||publicKey.crv!=='Ed25519'||Object.hasOwn(publicKey,'d'))return null;
    const key=await subtle.importKey('jwk',publicKey,{name:'Ed25519'},false,['verify']);
    if(!await subtle.verify('Ed25519',key,proof,bytes.encode(privateV123ReleaseMessage(config))))return null;
    return Object.freeze({origin:expectedOrigin,release,seed,generator});
  }catch{return null;}
}

export function matchesPrivateV123World(profile, world){
  return Boolean(profile&&world?.seed===profile.seed&&world.base?.generationProfile?.generator===profile.generator);
}

/** Do not create or activate a world on an unsealed shell or claimed seed. */
export function privateV123NewWorld(profile,{controllerRelease,mode,currentSeed,isUnused,survey}={}){
  if(!profile||controllerRelease!==profile.release||mode!=='rpg'||currentSeed===profile.seed||
    isUnused?.(profile.seed)!==true)return null;
  const admission=survey(profile.seed,profile.generator);
  return admission?.seed===profile.seed&&admission.generator===profile.generator ?
    Object.freeze({seed:profile.seed,generator:profile.generator,admission}):null;
}

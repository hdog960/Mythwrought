import assert from 'node:assert/strict';
import test from 'node:test';
import { webcrypto } from 'node:crypto';
import { privateV123Release, privateV123ReleasePublicKey, openPrivateV123Release, privateV123ReleaseMessage,
  matchesPrivateV123World, privateV123NewWorld } from '../src/manual-biomes/private-v123-release.mjs';
const subtle=webcrypto.subtle;
const keys=await subtle.generateKey('Ed25519',true,['sign','verify']);
const publicKey=await subtle.exportKey('jwk',keys.publicKey);
const config={origin:'https://owner-workshop-alpha.invalid',release:'20261222-alpha-private-v123-isolated-test',
  seed:30248,generator:'mythwrought-world-ascension-v123'};
const signature=Buffer.from(await subtle.sign('Ed25519',keys.privateKey,new TextEncoder().encode(privateV123ReleaseMessage(config)))).toString('hex');
const input={config:{...config,signature},publicKey,origin:config.origin,search:'',secure:true,documentRelease:config.release,
  moduleUrl:config.origin+'/src/main.mjs?mw-release='+config.release,subtle};
test('default dormant; exact independently signed private origin and shell only',async()=>{
 assert.equal(privateV123Release,null);assert.equal(privateV123ReleasePublicKey,null);
 assert.deepEqual(await openPrivateV123Release(input),config);
 for(const wrong of [{config:null},{origin:'https://public.invalid'},{secure:false},{search:'?alpha-preview'},
   {documentRelease:'older-shell'},{moduleUrl:config.origin+'/src/main.mjs'},
   {config:{...input.config,signature:'ff'.repeat(64)}},{config:{...input.config,seed:30249}},
   {config:{...input.config,generator:'mythwrought-world-ascension-v56'}},
   {publicKey:await subtle.exportKey('jwk',(await subtle.generateKey('Ed25519',true,['sign','verify'])).publicKey)}])
   assert.equal(await openPrivateV123Release({...input,...wrong}),null,JSON.stringify(wrong));
});
test('only explicit unclaimed stock RPG choice on sealed controller; prior worlds never matched',async()=>{
 const p=await openPrivateV123Release(input);
 let requests=0;
 const args={controllerRelease:p.release,mode:'rpg',currentSeed:5,isUnused:()=>true,survey:(seed,generator)=>{requests++;return{seed,generator};}};
 for(const bad of [{currentSeed:p.seed},{mode:'duplicative-rpg'},{mode:'freeplay'},{controllerRelease:null},{isUnused:()=>false}])
   assert.equal(privateV123NewWorld(p,{...args,...bad}),null);
 assert.equal(requests,0);
 assert.equal(privateV123NewWorld(p,args)?.seed,30248);assert.equal(requests,1);
 assert.equal(privateV123NewWorld(p,{...args,survey:()=>({seed:p.seed,generator:'v120'})}),null);
 const world=(seed,generator)=>({seed,base:{generationProfile:{generator}}});
 assert(matchesPrivateV123World(p,world(p.seed,p.generator)));
 for(const g of ['mythwrought-world-ascension-v48','mythwrought-world-ascension-v56',p.generator])
    assert.equal(matchesPrivateV123World(p,world(g===p.generator?5:p.seed,g)),false);
});

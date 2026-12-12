// Mountain V8 candidate namespace. Old releases only know their original
// localStorage key names and IndexedDB database names. No global monkeypatch,
// no worker-based exclusion, no migration, no deletion of old data.
import { worldSlotKey } from '../seeds.mjs';
import { expandTerrainStorage, packTerrainStorage } from '../terrain-save-runs.mjs';
export const V8_STORAGE_PREFIX='mythwrought-mountain-v8-isolated-v1:';
export const V8_ACTIVE_KEY='mythwrought-mountain-v8-active-v1';
export function prefixedStorage(raw,namespace){
 if(!raw||!['getItem','setItem','removeItem','key'].every(k=>typeof raw[k]==='function'))
  throw Error('Verified local storage required');
 const prefix=key=>namespace+String(key);
 const keys=()=>{const out=[];for(let i=0;i<raw.length;i++){
  const k=raw.key(i);if(typeof k==='string'&&k.startsWith(namespace))out.push(k.slice(namespace.length));
 }return out;};
 return Object.freeze({get length(){return keys().length;},key:i=>keys()[i]??null,
  getItem:k=>raw.getItem(prefix(k)),setItem:(k,v)=>raw.setItem(prefix(k),v),
  removeItem:k=>raw.removeItem(prefix(k))});
}
const worldPrefix = worldSlotKey(0).slice(0, -1);
const terrainSlot = key => typeof key === 'string' && key.startsWith(worldPrefix) &&
 /^-?\d+(?:-(?:integrity|backup)-v009)?$/.test(key.slice(worldPrefix.length));
export function mountainV8Storage(raw) {
 const storage = prefixedStorage(raw, V8_STORAGE_PREFIX);
 return Object.freeze({
  get length() { return storage.length; },
  key: storage.key,
  getItem(key) {
   const value = storage.getItem(key);
   return terrainSlot(key) ? expandTerrainStorage(value) : value;
  },
  setItem: (key, value) => storage.setItem(key, terrainSlot(key) ? packTerrainStorage(value) : value),
  removeItem: storage.removeItem,
 });
}
export function prefixedDatabaseFactory(raw,namespace){
 if(!raw||typeof raw.open!=='function')return null;
 const prefix=key=>namespace+String(key);
 return Object.freeze({open:(name,...args)=>raw.open(prefix(name),...args),
  ...(typeof raw.databases==='function'?{databases:async()=>{
   const list=await raw.databases();
   return list.filter(x=>typeof x.name==='string'&&x.name.startsWith(namespace))
    .map(x=>({...x,name:x.name.slice(namespace.length)}));
  }}:{})});
}
export const mountainV8DatabaseFactory=raw=>prefixedDatabaseFactory(raw,V8_STORAGE_PREFIX);
export function setMountainV8Active(raw,active){
 if(active)raw.setItem(V8_ACTIVE_KEY,'1');else raw.removeItem(V8_ACTIVE_KEY);
 if(raw.getItem(V8_ACTIVE_KEY)!==(active?'1':null))throw Error('Mountain storage selection could not be verified');
}

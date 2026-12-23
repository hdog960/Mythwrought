// Raw bearing observations only, never candidates, site witnesses or approvals.
export function createRoadFrontageFactBank({maxReads=4096}={}) {
  if (!Number.isSafeInteger(maxReads) || maxReads < 1 || maxReads > 16384) throw TypeError('invalid frontage read bound');
  let bound, expired=false, hits=0, uncached=0;
  const cache=new Map();
  const check=()=> {
    if (expired || !bound || bound.current() !== true) { expired=true; throw Error('stale frontage facts'); }
  };
  const api=Object.freeze({
    read(x,z,reader) {
      check();
      const key=x+','+z;
      if(cache.has(key)){hits++;return cache.get(key);}
      const cacheable=cache.size<maxReads;
      const row=reader();
      check();
      const owned=row===null||row===undefined?row:Object.freeze({...row});
      if(cacheable)cache.set(key,owned);
      else uncached++;
      return owned;
    },
    get counts(){return {reads:cache.size,hits,uncached};},
  });
  return Object.freeze({bind({world,key,current,boxes}){
    if(expired||!world||!key||typeof current!=='function'||!Array.isArray(boxes)||current()!==true)return null;
    if(bound) {
      if(bound.current()!==true){expired=true;return null;}
      if(bound.world!==world||bound.key!==key||JSON.stringify(bound.boxes)!==JSON.stringify(boxes))return null;
    } else bound={world,key,current,boxes:boxes.map(box=>Object.freeze([...box]))};
    return api;
  }});
}

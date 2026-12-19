// One positive, retained only by the lifetime of its archive worker. The real
// ranker owns the verifier; an input never supplies a cached authentication.
export function createRoadArchiveAuthenticationMemo() {
  let sealed, expired=false;
  const identity=({scope,site,expectedPlacementSha256,expectedPavingSha256})=>JSON.stringify([
    scope.seed,scope.generator,scope.site,site.id,site.biome,site.classification,site.center,
    expectedPlacementSha256,expectedPavingSha256,
  ]);
  const ownerReaders=world=>[world.base,world.get,world.base?.get,world.getPack2State,
    world.save,world.pack2Snapshot,JSON.stringify(world.base?.generationProfile)];
  const no=state=>({ok:false,state});
  return Object.freeze({observe(input,current,authenticate){
    if(expired||current()!==true)return no('stale-world');
    const key=identity(input), readers=ownerReaders(input.world);
    if(sealed) {
      if(sealed.world!==input.world||sealed.key!==key||
          sealed.placement!==input.placement||sealed.paving!==input.paving)
        return no('foreign-archive-authentication-context');
      if(sealed.current()!==true||readers.some((value,i)=>!Object.is(value,sealed.readers[i]))){
        expired=true;sealed=undefined;
        return no('stale-world');
      }
      return {...sealed.authentication,reused:true};
    }
    const authentication=authenticate();
    if(!authentication.ok)return authentication;
    if(current()!==true)return no('stale-world');
    sealed={world:input.world,key,placement:input.placement,paving:input.paving,current,readers,authentication};
    return {...authentication,reused:false};
  }});
}

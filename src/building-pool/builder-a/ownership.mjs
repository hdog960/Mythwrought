// Builder A: ownership of verified original manifest tuples only; does not establish vacancy.
const biomes=Object.freeze(["temperate","desert","snow","enchanted-forest","mountain"]);
const sizes=Object.freeze(["small","medium","large"]);
export function ownerIndex(biome,size,ordinal,maxOrdinal){
 const b=biomes.indexOf(biome),s=sizes.indexOf(size);
 if(b<0||s<0||!Number.isSafeInteger(maxOrdinal)||maxOrdinal<1||!Number.isSafeInteger(ordinal)||ordinal<1||ordinal>maxOrdinal)throw new RangeError("Unresolved original manifest slot");
 return (ordinal-1+b+s)%4;
}

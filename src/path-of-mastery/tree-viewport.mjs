// PM12 bounded zoom anchored in the tree viewport, no gameplay input authority.
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export function projectTreeZoom({oldZoom,newZoom,scrollX,scrollY,anchorX,anchorY,width,height,viewportWidth,viewportHeight}={}){
 if(![oldZoom,newZoom,scrollX,scrollY,anchorX,anchorY,width,height,viewportWidth,viewportHeight].every(Number.isFinite)||oldZoom<1||oldZoom>1.6||width<=0||height<=0||viewportWidth<0||viewportHeight<0)return null;
 const zoom=clamp(newZoom,1,1.6),x=clamp(anchorX,0,viewportWidth),y=clamp(anchorY,0,viewportHeight);
 return Object.freeze({zoom,x:clamp((scrollX+x)*zoom/oldZoom-x,0,Math.max(0,width*zoom-viewportWidth)),y:clamp((scrollY+y)*zoom/oldZoom-y,0,Math.max(0,height*zoom-viewportHeight))});
}

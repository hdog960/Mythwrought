// Appearance-only substitutions for the existing S5 fullscreen shader.
// The S3 phase vector, radius, visibility, color and lighting remain authoritative.
const changes=Object.freeze([
 [' if(r2>6.76)continue;',' if(r2>4.84)continue;'],
 [' float halo=(1.0-smoothstep(1.10,2.6,radius))*.14*uLunarVisibility[i];',' float phaseGlow=clamp(.5+.5*uLunarPhase[i].x,0.0,1.0);\n float halo=(1.0-smoothstep(1.05,2.2,radius))*(.018+.065*phaseGlow)*uLunarVisibility[i];'],
 ['   float lit=smoothstep(-.09,.09,local.x*uLunarPhase[i].y+z*uLunarPhase[i].x);','   float facing=local.x*uLunarPhase[i].y+z*uLunarPhase[i].x;\n   float softness=.035;\n   float lit=smoothstep(-softness,softness,facing);'],
 ['   float pigment=.13+.87*lit;','   float pigment=.09+.91*lit*(.83+.17*z);']
]);
export function refineLunarShader(original,{enabled=false}={}){
 if(enabled!==true||typeof original!=='string')return original;
 if(!original.includes('for(int i=0;i<3;i++){')||!changes.every(([old])=>original.split(old).length===2))return original;
 // Fixed softness avoids undefined derivatives in nonuniform disc branches.
 return changes.reduce((s,[old,next])=>s.replace(old,next),original);
}

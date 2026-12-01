export const TERRAIN17=Object.freeze([['petal ridge labyrinth'],['root fan terraces','sap valley folds','elder crown mounds'],['spore ripples','cap crown terraces','mycelium horseshoe'],['veil fingers','mist crater rim','haunt terraces'],['lumen flutes','opal ring hills','facet wave terraces'],['sun rib dunes','titan crescent bluff','amber staircase']].map(Object.freeze));
export function terrain17(b,k,x,z){if(!Number.isInteger(b)||b<0||b>5||!Number.isInteger(k)||k<0||k>=TERRAIN17[b].length)return 0;const r=Math.hypot(x,z);if(r>=52)return 0;const f=(1-r/52)**2,u=x/8,v=z/8,a=Math.atan2(z,x);const q=[
 [Math.sin(u+Math.cos(v*1.3))*Math.cos(v)],
 [Math.cos(a*4)*Math.min(1,r/12),-(Math.sin(u+v*.7)**2),Math.exp(-((r-16)**2)/100)*(.7+.3*Math.cos(a*3))],
 [Math.cos(v*1.5+Math.sin(u*.8)),Math.floor(Math.max(0,38-r)/8)/4,Math.exp(-((r-14)**2)/85)*Math.max(0,Math.cos(a))],
 [-Math.exp(-((u-v*.4)**2)/2)*Math.cos(v*.5)**2,Math.exp(-((r-22)**2)/70),-Math.floor(Math.max(0,36-r)/9)/4],
 [Math.sin(u*1.7)*Math.exp(-v*v/7),Math.cos(r/5)*Math.min(1,r/9),Math.floor((Math.sin(u+v)+1)*3)/6],
 [Math.sin(v+u*.45)*Math.exp(-u*u/8),Math.exp(-((r-18)**2)/75)*Math.max(0,Math.sin(a)),Math.floor(Math.max(0,38-Math.max(Math.abs(x),Math.abs(z)))/6)/6]
 ][b][k];return 16*f*q;}

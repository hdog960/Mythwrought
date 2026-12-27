// Independent source-only geometry candidates. Not mounted into revision8.
// Each footprint fades to zero at its perimeter; cave shapes intersect the local origin.
export const TERRAIN8=Object.freeze(['meadow-spurs','root-stair hills','spore scallops','mire hollows','crystal flutes','dune amphitheatres']);
export function terrain8(b,x,z){const r=Math.hypot(x,z);if(r>=48)return 0;const f=(1-r/48)**2;switch(b){
case 0:return f*15*Math.cos(x/8)*Math.cos(z/13);
case 1:return f*18*Math.floor(Math.max(0,36-r)/9)/4;
case 2:return f*13*Math.sin(r/5);
case 3:return -f*17*(.6+.4*Math.cos(x/5+z/9));
case 4:return f*16*Math.cos(x/4);
case 5:return f*14*Math.tanh(z/8)*Math.cos(x/11);
default:return 0;}}
export const CAVE8=Object.freeze(['meadow-pillared hall','root-spiral chamber','spore-twin dome','mire-vault','crystal-flute cave','buried-sun gallery']);
export function cave8(b,x,y,z){if(Math.abs(x)>28||Math.abs(z)>28||Math.abs(y)>16)return false;switch(b){
case 0:return (x/24)**2+(z/15)**2+(y/8)**2<1&&!(Math.abs(x)>5&&Math.abs(x)%8<2&&Math.abs(z)>3&&Math.abs(z)<9);
case 1:return (x/18)**2+(z/23)**2+(y/15)**2<1&&!(Math.abs(x)>6&&Math.abs(z)>6&&y<-4);
case 2:return ((x+10)/16)**2+(z/14)**2+(y/10)**2<1||((x-10)/16)**2+(z/14)**2+(y/12)**2<1;
case 3:return Math.abs(x)<22&&Math.abs(z)<9&&y>=-7&&y<8-Math.floor(Math.abs(z)/3);
case 4:return Math.abs(x)/26+Math.abs(y)/14+Math.abs(z)/18<1;
case 5:return Math.abs(x)<25&&Math.abs(z)<12&&Math.abs(y)<9&&!(Math.abs(x)>9&&Math.abs(z)>8);
default:return false;}}

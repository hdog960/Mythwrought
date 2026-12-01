// Three additional deep anomaly chamber candidates. Unmounted until route admission is qualified.
export const EXTRA_ANOMALIES=Object.freeze(['aether organ vault','inverted crystal amphitheatre','buried sun labyrinth']);
export function anomaly9(b,x,y,z){
 if(Math.abs(x)>30||Math.abs(z)>30||Math.abs(y)>18)return false;
 switch(b){
 case 0:return (x/28)**2+(z/22)**2+(y/15)**2<1&&!(Math.abs(x)>7&&Math.abs(x)%9<2&&Math.abs(z)>5&&Math.abs(z)<14);
 case 1:return (Math.abs(x)+Math.abs(z)<30&&Math.abs(y)<16-Math.floor((Math.abs(x)+Math.abs(z))/3))||(Math.abs(x)<5&&Math.abs(z)<5&&Math.abs(y)<18);
 case 2:return Math.abs(x)<27&&Math.abs(z)<25&&Math.abs(y)<9&&!(Math.abs(x)>6&&Math.abs(x)%10<3&&Math.abs(z)>5&&Math.abs(z)<18);
 default:return false;
 }
}

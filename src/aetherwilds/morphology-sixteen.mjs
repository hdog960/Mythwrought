export const FORMS16=Object.freeze([['wind comb','meadow crescent'],['root fingers','sap ridge'],['gill waves','cap terrace'],['veil trench','mist spiral'],['opal fan','lumen rim'],['dune crest','titan steps']].map(Object.freeze));
export function terrain16(b,k,x,z){if(!Number.isInteger(b)||b<0||b>5||![0,1].includes(k))return 0;const r=Math.hypot(x,z);if(r>=50)return 0;const f=(1-r/50)**2,u=x/8,v=z/8,a=Math.atan2(z,x);const q=[
 [Math.sin(u*1.4)*Math.exp(-v*v/6),Math.cos(r/7+a)*Math.sin(a)],
 [Math.cos(a*3)*Math.min(1,r/14),Math.exp(-((v+.4*u)**2)/3)*Math.cos(u/2)],
 [Math.sin(v+Math.sin(u)),Math.floor(Math.max(0,35-r)/7)/5*Math.cos(a)],
 [-Math.exp(-((u+v*.8)**2)/2),Math.sin(r/5-a)*Math.min(1,r/10)],
 [Math.cos(a*6)*Math.min(1,r/12),Math.exp(-((r-18)**2)/55)*Math.cos(a*2)],
 [Math.cos(u+v*.65)*Math.exp(-v*v/9),Math.floor(Math.max(0,42-Math.max(Math.abs(x),Math.abs(z)))/7)/6]
 ][b][k];return 16*f*q;}
export const CAVES16=Object.freeze([['petal lantern hall','wind keyhole'],['root cross vault','sap crescent'],['gill drum','cap fork'],['veil nave','mist bent gallery'],['opal lens','lumen cross'],['dune dome','titan stair hall']].map(Object.freeze));
export function cave16(b,k,x,y,z){if(Math.abs(x)>29||Math.abs(z)>29||Math.abs(y)>16||!Number.isInteger(b)||b<0||b>5||![0,1].includes(k))return false;const a=Math.abs(x),c=Math.abs(z),d=Math.abs(y);
 if(k===0)switch(b){case 0:return (x/25)**2+(z/25)**2+(y/12)**2<1&&!(a>8&&c>8&&a+c>30);case 1:return (a<24&&c<8||a<8&&c<24)&&d<12;case 2:return a<20&&c<20&&d<12&&a+c<31;case 3:return a<12&&c<26&&y>-11&&y<15-Math.floor(a/3);case 4:return (x/27)**2+(z/16)**2+(y/10)**2<1;case 5:return (x/27)**2+(z/24)**2+(y/15)**2<1&&y<12;}
 switch(b){case 0:return ((x/18)**2+(z/17)**2<1||a<6&&z>-3&&z<27)&&d<9;case 1:return a<25&&Math.abs(z-8*Math.cos(x/13))<9&&d<11;case 2:return a<25&&d<10&&(c<5||Math.abs(z-x*.6)<6||Math.abs(z+x*.6)<6);case 3:return a<24&&Math.abs(z-10*Math.sin(x/10))<7&&d<11;case 4:return (a<25&&c<7||a<7&&c<25)&&d<9;case 5:return a<25&&c<15&&y>-12&&y<11-Math.floor(a/6);}return false;}

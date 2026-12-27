import {BLOCK} from '../voxel.mjs';
import {ENVIRONMENT_GROUND as rock} from '../environment-ground.mjs';

// Surface relief inside the tile is continuous except at an authored scarp.
function motif(glyph,u,v){
  const radius=Math.min(1,Math.hypot(u,v));
  switch(glyph){
    case 'g':return [4*(1-radius),6+5*(1-radius),BLOCK.GRASS];
    case 's':return [6-2.2*v,8+8*(1-radius),rock.scree];
    case 'r':return [10+8*(1-Math.abs(v)),9+11*(1-Math.abs(u)),rock.slate];
    case 'p':return [9+17*(1-radius),9+13*(1-radius),rock.scree];
    case 'c':return [v>-.3?18:7,7+15*(1-Math.abs(u)),rock.slate];
    case 't':return [8+4*Math.floor((v+1)*1.4),7+10*(1-radius),rock.scree];
    case 'a':return [12+6*(1-radius),8-16*(1-Math.abs(u))*(1-Math.abs(v)),rock.slate];
    case 'd':return [-2+7*radius,8+12*radius,rock.scree];
    case 'u':return [3+5*Math.abs(u),14+16*(1-radius),rock.slate];
    case 'f':return [5+9*Math.max(0,1-Math.abs(u+.65*v)),6+9*(1-radius),rock.scree];
    case 'm':return [12*(1-radius*radius),8+8*(1-radius),BLOCK.GRASS];
    case 'v':return [Math.abs(u)<.22?-4:8,7+9*Math.abs(u),rock.scree];
    case 'o':return null;
    case 'b':return [10+10*(1-Math.abs(u*v)),11+19*(1-radius),rock.gneiss];
    case 'k':return [24*Math.max(0,1-radius),10+13*(1-radius),rock.scree];
    case 'h':return [8+10*Math.max(0,1-Math.abs(u-v)),7+12*(1-radius),rock.gneiss];
    case 'q':return [-5+16*radius*radius,9+14*radius,rock.scree];
    case 'l':return [4+5*Math.floor(2.9*(u+1)/2)+2.5*v,7+10*(1-radius),rock.scree];
    case 'e':return [13+7*(1-radius),8-19*(1-Math.abs(u))*(1-Math.abs(v)),rock.slate];
    case 'j':return [5+13*Math.min(1,2.5*Math.abs(u-.34*v)),7+9*Math.abs(u),rock.gneiss];
    case 'n':return [radius<.58?24:9,11+16*(1-radius),rock.gneiss];
    case 'x':return [5+4*Math.floor(2.9*(u+v+2)/4)+6*Math.abs(u-v),8+10*(1-radius),rock.slate];
    case 'i':return [5+10*(1-Math.abs(u))*Math.abs(v),15+15*(1-radius),rock.gneiss];
    default:return null;
  }
}

export function sculptedColumn(site,u,v,offPath,norm){
  if(offPath<=1)return [site.floor-9,site.floor,rock.scree];
  const rows=site.sculpted.rows,width=rows[0].length;
  const px=(u+1)*(width-1)/2,pz=(v+1)*(rows.length-1)/2;
  const i=Math.round(px),j=Math.round(pz);
  const profile=motif(rows[j]?.[i],2*(px-i),2*(pz-j));
  const blend=Math.min(1,(offPath-1)/4);
  if(!profile)return offPath<3?[site.floor-7,site.floor,rock.scree]:null;
  const [rise,depth,material]=profile;
  const top=site.floor+Math.floor(rise*blend),bottom=site.floor-Math.floor((depth*blend+8*(1-blend))*(1-.25*norm));
  return bottom<=top?[bottom,top,material]:null;
}

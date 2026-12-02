// HB6 S35 bounded same-ID successors. Preserve Reedwatch S33 effective version: no improvement in S35 trial.
import {reinforceHearthsServiceBearing} from './session24-bearing.mjs';
import {getHearthsSession34Services} from './session34-services.mjs';
import {getHearthsSession33BearingSuccessors} from './session33-bearing.mjs';
export function getHearthsSession35BearingPriors(){const rows=[...getHearthsSession34Services(),...getHearthsSession33BearingSuccessors().map(s=>s.effective)].filter(b=>b.id!=='r1:lighthouse:temperate:small:002');const ids=["r1:stable:snow:medium:003","r1:harbor-office:enchanted-forest:medium:002","r1:farm-barn:snow:large:002","r1:lighthouse:desert:large:003","r1:fishing-lodge:desert:large:003","r1:farm-barn:temperate:large:004","r1:greenhouse:desert:large:003","r1:greenhouse:temperate:large:004","r1:farm-barn:desert:medium:004","r1:bathhouse:snow:medium:003"];if(rows.length!==ids.length||rows.some((b,i)=>b.id!==ids[i]))throw Error('S35 identity changed');return rows;}
export function getHearthsSession35BearingSuccessors(){return getHearthsSession35BearingPriors().map(b=>reinforceHearthsServiceBearing(b));}

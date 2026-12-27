import {model} from '../../mob-preview/models.mjs';

function annotate({elevation,food,...traits}){
  return Object.freeze({...traits,elevation:Object.freeze(elevation),food:Object.freeze(food)});
}

export const frontierWildlife=Object.freeze([
  annotate({
    id:'frontier-windcut-kite',displayName:'Windcut Kite',temperament:'passive',locomotion:'fly',
    radius:.23,height:.54,elevation:[145,181],habitat:'Exposed Windcut sill and open air on the approach side',
    food:['carrion','ledge insects'],behavior:'Perches in pairs, circles updrafts and flees into open air when approached',
    resource:'veilreach:resource:molted-kite-quill',use:'Fletching for a light aerial bolt'
  }),
  annotate({
    id:'frontier-lanterncap-grazer',displayName:'Lanterncap Grazer',temperament:'territorial',locomotion:'crawl',
    radius:.31,height:.47,elevation:[145,148],habitat:'Dry floor of the lower Windcut Hollow chamber',
    food:['veilreach:flora:hollow-lanterncap'],behavior:'Browses fungi in dim chambers, rattles its shell when disturbed and defends its feeding patch',
    resource:'veilreach:resource:grazer-shell-scale',use:'Abrasion-resistant lining for cave gear'
  }),
  annotate({
    id:'frontier-fault-raptor',displayName:'Fault Raptor',temperament:'hostile',locomotion:'walk',
    radius:.35,height:1.1,elevation:[166,187],habitat:'Gleamstep fault shoulders with a low step down to the valley',
    food:['small grazing invertebrates'],behavior:'Waits on the shoulder, lowers its neck before a short ground rush and retreats uphill after a miss',
    resource:'veilreach:resource:fault-raptor-tendon',use:'Flexible draw cord for compact equipment'
  })
]);

// Reuse the authored voxel mesh format and existing animation joint channels.
function kite(box){
  box(0,.26,0,.23,.22,.42,'586875');
  box(0,.35,.24,.17,.17,.18,'bdac8c');
  box(0,.31,.36,.07,.06,.13,'b8863e');
  for(const side of [-1,1]){
    box(side*.26,.30,-.02,.40,.045,.27,'8496a0',side*4);
    box(side*.51,.32,-.11,.21,.035,.16,'5a7480',side*4);
    box(side*.075,.23,-.29,.08,.04,.28,'425865',side*2);
    box(side*.086,.074,.06,.046,.13,.068,'b8863e',side);
  }
}

function grazer(box){
  box(0,.20,-.04,.47,.22,.56,'4e5240');
  box(0,.31,-.06,.48,.23,.53,'687254');
  box(0,.395,-.09,.33,.12,.37,'adb581');
  box(0,.16,.28,.22,.15,.19,'7c6d4c');
  for(const side of [-1,1]){
    for(const z of [-.24,0,.18])box(side*.23,.085,z,.17,.16,.083,'514d38',side);
    box(side*.07,.27,.34,.037,.13,.055,'b09f64',side*2);
  }
}

function raptor(box){
  box(0,.58,-.11,.43,.39,.57,'6e5853');
  box(0,.77,.17,.23,.51,.23,'9c7764');
  box(0,.96,.34,.26,.21,.23,'a78b68');
  box(0,.91,.49,.16,.09,.21,'b38b4a');
  box(0,.48,-.43,.15,.15,.58,'695956',2);
  for(const side of [-1,1]){
    box(side*.15,.29,-.09,.14,.57,.16,'7d6657',side);
    box(side*.15,.065,.02,.16,.11,.31,'5a504b',side);
    box(side*.24,.62,.02,.12,.085,.34,'887069',side*2);
  }
}

export function createFrontierWildlifeModels(){
  const authors=[kite,grazer,raptor];
  return new Map(frontierWildlife.map(({id},index)=>[id,model(authors[index])]));
}

import {additionalSculptedTerrain} from './frontier-extra-landforms.mjs';
import {erosionFieldTerrain} from './frontier-erosion-landforms.mjs';
import {finalSculptedTerrain} from './frontier-final-landforms.mjs';

function terrain(id,name,formation,size,floor,radius,radiusZ,rows){
  const width=Math.max(...rows.map(row=>row.length));
  return Object.freeze({id,name,formation,size,floor,radius,radiusZ,
    rows:Object.freeze(rows.map(row=>row.padEnd(width,'.')))});
}

// The diagrams describe ground plans. Each occupied character has solid
// columns with its own surface and underside, including naturally open saddles.
export const sculptedTerrainForms=Object.freeze([
  terrain('splayed-deposit','Splayed Deposit','Three diverging talus fans under one sheltered shelf','large',148,32,27,
    ['..cr...','.crsf..','crssfg.','ggssffg','.fsfsf.','ff.o.ff','f.....f']),
  terrain('shore-needle','Shore Needle','A tapered headland with a high terminal needle','medium',149,24,17,
    ['.....p.','....pp.','..rrrp.','sssrrrr','..ssup.','....up.','.......']),
  terrain('fern-sweep','Fern Sweep','An open-sided crescent with stepped lee terraces','medium',144,22,22,
    ['..sst..','.sttcc.','stso.cc','ggg..ss','ggo...s','.sss...','..ss...']),
  terrain('hearth-amphitheater','Hearth Amphitheater','A deep central catch with three high outer scarps','monumental',153,44,38,
    ['.crrrc.','crdddr.','cdd.ddc','sdddggs','cddgddc','.cddtc.','..ccc..']),
  terrain('long-lip-buttress','Long Lip Buttress','A wide hanging plate over a single braced toe','large',150,32,23,
    ['....aaa','...aaaa','..baaru','sssasuu','..bbbu.','...bb..','..bb...']),
  terrain('separate-crowns','Separate Crowns','Two off-center summits above a common saddle','large',156,36,27,
    ['..p..c.','.pr.rcc','rrr.ssc','sssssss','gm...rs','.mmm.rr','..g..r.']),
  terrain('three-lowered-ribs','Three Lowered Ribs','Parallel ribs terminating at different shelves','medium',147,23,19,
    ['..r.r..','.rr.rr.','rrs.srr','gsssgss','..u.u..','.uu.uu.','uu...u.']),
  terrain('cinder-stacks','Cinder Stacks','Four staggered cones separated by loose scree','large',157,31,29,
    ['.k...k.','kkfffk.','.f.f.f.','sfsfsfs','..f.kk.','.kkffk.','..k....']),
  terrain('wind-open-arch','Wind-open Arch','Raised west and east shoulders around a broad void','medium',151,25,21,
    ['..aa...','.baab..','bb..bb.','gssgsss','..d.dd.','..dd.d.','.....d.']),
  terrain('cloven-face','Cloven Face','A narrow fault separates two eastward rock faces','large',152,30,25,
    ['.cc..p.','ccv.ccp','scv.srp','gssgsss','s.v.cc.','.cv.cc.','..c.c..']),
  terrain('seven-step-verge','Seven-step Verge','Offset rock treads lead across a north-facing cliff','medium',146,23,18,
    ['..ttt..','..tctt.','.ttc.t.','sstssgg','tttssh.','tt..hhh','...hh..']),
  terrain('fluted-shoulder','Fluted Shoulder','Six narrow drainage channels between wind-fluted ribs','large',154,33,28,
    ['rvrvrvr','rrvrvrr','.rvvrv.','sssgsss','.rvvvr.','rvvrvvr','..rgr..']),
  terrain('storm-blockfield','Storm Blockfield','Raised angular blocks cluster around a sheltered corridor','medium',145,22,18,
    ['.b.b...','b.b.bb.','.gg..b.','sggssgg','bb..b.b','b..bb.b','...b...']),
  terrain('wide-bell-bowl','Wide Bell Bowl','A broad lee bowl with a raised outer flange','monumental',152,46,40,
    ['..srrc.','.sdrrcc','sdoddsr','gdddsgr','sodddsr','.sddsr.','..ssr..']),
  terrain('forked-sheet','Forked Sheet','Two stone tongues divided by a shallow interior split','large',147,34,26,
    ['aa.....','aaaa...','..aarr.','sssgssg','..b.rrr','..bbu.r','...uu..']),
  terrain('wind-cut-wedge','Wind-cut Wedge','A rapidly tapering spur with a heavy back wall','medium',151,27,16,
    ['....cc.','...cc..','rrrcc..','srrssss','rrbg...','.bbg...','..bg...']),
  terrain('three-saddles','Three Saddles','Three low necks set between raised outer shoulders','large',146,37,26,
    ['.pp..p.','ppd.rpp','rdsddrr','sssgsss','rddssdr','rpp.ppr','..pp...']),
  terrain('trumpet-ramp','Trumpet Ramp','A narrow throat flares into two broad rock terraces','medium',145,26,20,
    ['...tt..','..ttts.','..s.scc','gssssss','..s.scr','...ccrr','....cr.']),
  terrain('lost-spur-field','Lost Spur Field','Disconnected scarps surround a continuous protected route','monumental',150,43,36,
    ['rr...cc','rr..pcc','.rr..cc','gsssssg','..pp.b.','p....bb','pp...bb']),
  terrain('double-pier-gate','Double Pier Gate','Two natural buttresses hold one raised ceiling span','large',155,31,24,
    ['..bb...','.bbaa..','b.a.ab.','gsssssg','bb...bb','.bdd.b.','...dd..']),
  terrain('hanging-thread-sill','Hanging Thread Sill','A shelf with a long unsupported-looking lip and deep trailing root','medium',151,24,20,
    ['...aaa.','..aaab.','.r..ab.','ssrsssg','..u.b..','..uu...','..u....']),
  terrain('fallen-bore','Fallen Bore','A collapsed arch leaves two high supports beside an open notch','large',153,33,27,
    ['.b..b..','.baaab.','bv..vb.','sss.ss.','sddddd.','.sd.sd.','..d...d']),
  terrain('crossed-rill-slit','Crossed Rill Slit','Two asymmetrical channels meet under a raised shelf','small',139,14,13,
    ['..r....','.srv...','sdvvrc.','ssssssg','..vrcc.','..v.cc.','...c...']),
  terrain('ridge-stone-tail','Ridge Stone Tail','A compact high ridge ends in a trailing root mass','small',144,14,12,
    ['....p..','..rpp..','.grpr..','sssssss','.uurm..','...uur.','....u..']),
  ...additionalSculptedTerrain(terrain),
  ...erosionFieldTerrain(terrain),
  ...finalSculptedTerrain(terrain)
]);

const prefix='mythwrought-world-ascension-v86-';
const formsById=new Map(sculptedTerrainForms.map(form=>[form.id,form]));
const byGenerator=new Map(sculptedTerrainForms.map(form=>[prefix+form.id,form]));
export const landformWorldGenerators=Object.freeze([...byGenerator.keys()]);
export const originalLandform=id=>formsById.get(id)??null;
export const landformForWorldGenerator=generator=>byGenerator.get(generator)??null;
export const worldGeneratorForLandform=id=>formsById.has(id)?prefix+id:null;

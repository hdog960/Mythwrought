export function lateArchipelagoDungeons(dungeon,room){
  return [
    dungeon('skyroot-throat-scriptorium','skyroot-fork','skyroot-saddle',15,7,[
      room('scriptorium-mouth','entrance',8,0,2,2,4),
      room('saddle-needle','trap',1,0,3,3,4),
      room('lower-copy-table','puzzle',1,-8,3,3,4,-1),
      room('scribe-crossing','gallery',-7,0,2,2,3),
      room('lost-index','secret',-7,-8,2,2,4,-1),
      room('quiet-copy-cell','secret',-7,8,2,2,3)
    ],[[0,1],[1,2],[1,3],[2,4,'hidden'],[3,5,'hidden']],[1,2],
    'rune-sequence',[0,2,1,3],[0,2,1,3],'skyroot-scribe-register',
    'Copy the two long cuts first. The surviving draft puts the unmarked short cut last.',[[1,3]]),
    dungeon('obsidian-riser-works','obsidian-steps','steps-apex',14,7,[
      room('riser-mouth','entrance',7,0,2,2,4),
      room('hammer-lane','trap',0,0,3,3,4),
      room('fulcrum-check','puzzle',0,6,3,3,4),
      room('ash-sorting','workshop',-7,0,2,2,4,-1),
      room('finished-pivot-cell','secret',-7,6,1,1,3),
      room('spare-riser-room','secret',-7,-6,1,1,4,-1)
    ],[[0,1],[1,2],[1,3],[2,4,'hidden'],[3,5,'hidden']],[1,2],
    'weighted-pedestals',[0,2,1,3],[],'obsidian-fulcrum-key',
    'The wide load marks belong on the two pans beside the hammer axis.',[[1,3]]),
    dungeon('pilgrim-sealed-galleries','terrace-pilgrimage','pilgrim-overlook',20,9,[
      room('pilgrim-seal-mouth','entrance',11,0,2,2,4),
      room('procession-step','trap',3,0,3,3,4),
      room('low-copy-bench','workshop',3,-9,2,2,4,-2),
      room('pilgrim-paired-marks','puzzle',-6,-9,3,3,4,-2),
      room('inscribed-walls','secret',-6,0,2,2,4),
      room('return-draft','secret',3,8,2,2,3)
    ],[[0,1],[1,2],[2,3],[3,4,'hidden'],[1,5,'hidden']],[1,2,3],
    'paired-switches',[0,1,0,1],[1,2],'pilgrim-jointed-plate',
    'Keep the two opposed remnants lit. Each intact brass link takes two lamps with it.',[[1]]),
    dungeon('lockwater-tributary-crypt','lockwater-courts','locks-second-court',18,8,[
      room('tributary-entry','entrance',10,0,2,2,4),
      room('pressure-aisle','trap',2,0,3,3,4),
      room('tributary-turn','puzzle',-6,0,3,3,4,-1),
      room('inspection-gallery','gallery',2,8,2,2,3),
      room('last-gate-cavity','secret',-6,8,2,2,3,-1),
      room('split-panel-shelf','secret',2,15,2,2,3)
    ],[[0,1],[1,2],[1,3],[2,4,'hidden'],[3,5,'hidden']],[1,2],
    'dial-alignment',[2,1,3,0],[0,0,1,2,2,2],'lockwater-tributary-seal',
    'The still basin stays empty. Set two marks at the inlet, one at the rest and three at the exit.',[[1,3]]),
    dungeon('loom-counterweight-vault','whiteglass-loom','loom-lower-pin',16,7,[
      room('vault-under-loom','entrance',9,0,2,2,4),
      room('counterweight-run','trap',1,0,3,3,4),
      room('loom-service-bend','junction',1,-8,2,2,3),
      room('spindle-notches','puzzle',-7,-8,3,3,4),
      room('counterweight-locker','secret',-7,0,2,2,4),
      room('draft-count-store','secret',1,7,2,2,3)
    ],[[0,1],[1,2],[2,3],[3,4,'hidden'],[1,5,'hidden']],[1,2,3],
    'rune-sequence',[2,1,3,0],[2,1,3,0],'whiteglass-spindle-cap',
    'Use the cast before the two shallow cuts. The split pin is the last entry.',[[1]]),
    dungeon('blackecho-shutter-well','blackecho-passage','echo-soundbox',18,8,[
      room('well-ledge-mouth','entrance',10,0,2,2,4),
      room('well-bracket','trap',2,0,3,3,4),
      room('quiet-shutters','puzzle',2,8,3,3,4,-1),
      room('return-shade','sanctuary',-6,0,2,2,4,-1),
      room('shadow-shutter','secret',-6,8,2,2,3,-1),
      room('echo-spare-seat','secret',-6,-8,2,2,4)
    ],[[0,1],[1,2],[1,3],[2,4,'hidden'],[3,5,'hidden']],[1,2],
    'paired-switches',[1,0,1,0],[0,1],'blackecho-shutter-spacer',
    'Leave the shutters facing the spring dark. The two empty marks face the return shade.',[[1,3]]),
    dungeon('weather-vane-blind-run','weather-vane-field','vane-lower-south',15,7,[
      room('blind-run-mouth','entrance',8,0,2,2,4),
      room('lost-vane-lane','trap',1,0,3,3,4),
      room('last-vane-book','puzzle',1,8,3,3,4),
      room('vane-crew-step','gallery',-7,0,2,2,4,-1),
      room('vane-stem-hole','secret',-7,8,2,2,4),
      room('undercut-rest','secret',-7,-8,2,2,3,-1)
    ],[[0,1],[1,2],[1,3],[2,4,'hidden'],[3,5,'hidden']],[1,2],
    'weighted-pedestals',[0,2,1,3],[],'blind-run-vane-centering-ring',
    'Use the opposed wind points. Both marked faces must take the same load.',[[1,3]]),
    dungeon('bell-lower-resonance','bell-ravine','bell-rim',15,7,[
      room('lower-bell-mouth','entrance',8,0,2,2,4),
      room('resonance-frame','trap',1,0,3,3,4),
      room('bell-frame-table','puzzle',1,-7,3,3,4),
      room('bell-seat','gallery',1,7,2,2,4),
      room('drumming-pier','secret',-7,-7,2,2,3),
      room('hushed-ledge','secret',9,7,2,2,3)
    ],[[0,1],[1,2],[1,3],[2,4,'hidden'],[3,5,'hidden']],[1,2],
    'dial-alignment',[0,1,3,2],[1,2,2,2,3,3],'lower-bell-shaft-loop',
    'Let the hush dial stay at zero. Keep the far bend below the strongest ringing mark.',[[1,3]]),
    dungeon('high-sills-instrument-ward','three-sills','sills-open-crown',20,8,[
      room('instrument-ward-entry','entrance',12,0,2,2,4),
      room('crown-brake','trap',4,0,3,3,4),
      room('ward-cold-trough','sanctuary',4,-8,2,2,4,-1),
      room('ordered-braces','puzzle',-4,0,3,3,4),
      room('crown-mending-room','workshop',-4,8,2,2,4,-1),
      room('third-brace-locker','secret',-12,8,2,2,3,-1)
    ],[[0,1],[1,2],[1,3],[3,4],[4,5,'hidden']],[1,3,4],
    'rune-sequence',[3,1,2,0],[3,1,2,0],'instrument-ward-brace',
    'The upper cuts go from the cold trough toward the crown. The required first cut faces the storm.'),
    dungeon('tidebreak-edge-locker','tidebreak','tidebreak-outer-bowl',18,8,[
      room('locker-spill-entry','entrance',10,0,2,2,4),
      room('iron-walk','trap',2,0,3,3,5),
      room('pan-tread','gallery',2,-8,2,2,4),
      room('return-scale','puzzle',-6,-8,3,3,4),
      room('oil-rest','sanctuary',-6,0,2,2,3,-1),
      room('retained-catch-cell','secret',-6,8,2,2,4)
    ],[[0,1],[1,2],[2,3],[3,4],[4,1,'loop'],[4,5,'hidden']],[1,4],
    'weighted-pedestals',[1,3,2,0],[],'tidebreak-return-scale-lock',
    'The inner and outer pans face the loading marks; the side marks remain vacant.'),
    dungeon('oldstone-signal-depths','oldstone-signal','signal-court',20,8,[
      room('signal-depths-mouth','entrance',12,0,2,2,4),
      room('late-call','trap',4,0,3,3,4),
      room('under-call-west','gallery',-4,0,2,2,4,-1),
      room('upper-recall-table','puzzle',4,8,3,3,4),
      room('shared-low-turn','junction',-4,8,2,2,4,-1),
      room('reed-socket-cell','secret',-12,8,2,2,4,-1)
    ],[[0,1],[1,2],[1,3],[2,4],[3,4,'loop'],[4,5,'hidden']],[1,2,4],
    'paired-switches',[0,1,0,1],[1,2],'oldstone-recall-socket',
    'The last call leaves the nearest lamp dark and turns the far pair until the spacing matches.')
  ];
}

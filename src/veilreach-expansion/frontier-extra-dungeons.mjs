export function supplementalArchipelagoDungeons(dungeon,room){
  return [
    dungeon('headland-filter-cistern','windfold-chain','windfold-headland',20,8,[
      room('cistern-entry','entrance',12,0,2,2,4),
      room('filter-throat','trap',4,0,3,3,4),
      room('wash-marks','puzzle',-5,0,3,3,4),
      room('overflow-table','gallery',4,-8,2,2,3),
      room('scrivener-slit','secret',-5,8,2,2,3),
      room('rain-pocket','secret',4,-15,2,2,3)
    ],[[0,1],[1,2],[1,3],[2,4,'hidden'],[3,5,'hidden']],[1,2],
    'dial-alignment',[2,3,1,0],[0,0,1,1,1,2],'cistern-gradient-plaque',
    'The shallow inlet is zero. The warm line is one, the floor mark two, and the last catch three.',[[1,3]]),
    dungeon('sound-bastion-archive','lattice-sound','sound-bastion',15,7,[
      room('bastion-entrance','entrance',8,0,2,2,4),
      room('echo-cache-hall','trap',0,0,3,3,4),
      room('table-of-relays','puzzle',0,8,3,3,4),
      room('staff-ledge','gallery',0,-7,2,2,3),
      room('first-repeater-store','secret',-8,8,2,2,4),
      room('lattice-account-cell','secret',-8,-7,2,2,3)
    ],[[0,1],[1,2],[1,3],[2,4,'hidden'],[3,5,'hidden']],[1,2],
    'rune-sequence',[1,3,0,2],[1,3,0,2],'bastion-repeater-tally',
    'Copy the east and west relay cuts before the two central line marks.',[[1,3]]),
    dungeon('harbors-tide-lock','twin-harbors','harbors-open-road',20,8,[
      room('tide-lock-mouth','entrance',12,0,2,2,3),
      room('tide-stop','trap',4,0,3,3,4),
      room('sluice-brace','junction',4,-8,2,2,4),
      room('headwater-gauges','puzzle',-4,-8,3,3,4),
      room('covered-backwater','sanctuary',-4,0,2,2,4),
      room('balance-spare','secret',-12,0,2,2,4)
    ],[[0,1],[1,2],[2,3],[3,4],[4,1,'loop'],[4,5,'hidden']],[1,4],
    'weighted-pedestals',[0,2,1,3],[],'harbor-headwater-counter',
    'Keep the sideways pans loaded; the central-flow pans carry an empty mark.'),
    dungeon('south-wall-conduit','four-gates','gates-south-wall',20,8,[
      room('conduit-lintel','entrance',12,0,2,2,4),
      room('outer-landing','trap',4,0,3,3,5),
      room('sighting-notch','gallery',4,8,2,2,4),
      room('drop-scale','puzzle',-4,0,3,3,4),
      room('the-late-sight','secret',-4,8,2,2,3),
      room('spare-plate-cavity','secret',-12,0,2,2,4)
    ],[[0,1],[1,2],[1,3],[2,4,'hidden'],[3,5,'hidden']],[1,2],
    'paired-switches',[0,1,0,1],[1,2],'south-wall-sight-plate',
    'Leave the lamp over the return socket dark. Set the opposite pair along the sight line.',[[1,3]]),
    dungeon('highwater-suspended-well','highwater-bend','highwater-high-bowl',22,9,[
      room('well-entry','entrance',13,0,2,2,4),
      room('well-shaft','trap',5,0,3,3,4),
      room('inlet-ledge','workshop',5,8,2,2,4),
      room('depth-weigh-stations','puzzle',-3,8,3,3,4),
      room('suspended-bench','sanctuary',-3,0,2,2,4),
      room('far-bucket-niche','secret',-11,8,2,2,4)
    ],[[0,1],[1,2],[2,3],[3,4],[4,1,'loop'],[3,5,'hidden']],[1,2,3],
    'weighted-pedestals',[1,3,2,0],[],'suspended-well-bucket-pin',
    'Only the long pair belongs to the suspended line. Leave the side pans clear.'),
    dungeon('east-compass-magazine','broken-compass','compass-east-wall',16,8,[
      room('magazine-face','entrance',8,0,2,2,4),
      room('magazine-warning','trap',0,0,3,3,4),
      room('supply-landing','junction',0,-8,2,2,3),
      room('hinge-table','puzzle',-8,0,3,3,4),
      room('turning-shelf','gallery',-8,-8,2,2,3),
      room('southern-locker','secret',0,8,2,2,4)
    ],[[0,1],[1,2],[2,4],[4,3],[3,1,'loop'],[1,5,'hidden']],[1],
    'rune-sequence',[3,2,0,1],[3,2,0,1],'magazine-hinge-brace',
    'Start with the lower locker mark, then follow the table cut and its two copies.'),
    dungeon('shield-light-gallery','lantern-confluence','lantern-east-shield',21,8,[
      room('shield-light-entry','entrance',13,0,2,2,4),
      room('wick-shelf','trap',5,0,3,3,4),
      room('air-return','sanctuary',5,-8,2,2,4),
      room('trim-shadows','puzzle',-4,0,3,3,4),
      room('bottom-drawing','secret',-4,8,2,2,4),
      room('sling-weight','secret',-4,-8,2,2,3)
    ],[[0,1],[1,2],[1,3],[3,4,'hidden'],[3,5,'hidden']],[1,3],
    'dial-alignment',[1,0,2,3],[0,2,2,3,3,3],'shield-light-sling',
    'Leave the return dial at rest. Match the other three shadows to the trim book.',[[1,3]]),
    dungeon('sundial-eight-marks','sundial-reach','sundial-morning-wall',20,8,[
      room('marks-landing','entrance',12,0,2,2,4),
      room('split-throat','trap',4,0,3,3,4),
      room('true-morning-seat','gallery',4,-8,2,2,3),
      room('eight-point-register','puzzle',4,8,3,3,4),
      room('shadow-break','workshop',-5,8,2,2,4),
      room('late-shadow-room','secret',-5,0,2,2,4)
    ],[[0,1],[1,2],[1,3],[3,4],[4,5,'hidden']],[1,3,4],
    'paired-switches',[1,0,1,0],[0,1],'sundial-eight-mark-disc',
    'Only alternating positions are exposed at the first useful reading.')
  ];
}

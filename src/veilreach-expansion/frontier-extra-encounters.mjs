export function supplementalFrontierEncounters(encounter,move){
  return [
    encounter('highridge-loom-heart','Highridge Loom Heart','boss','cradle-run','cradle-north-rim',[.72,2.42],8,
      'cradle-north-rim','highridge-loom-hub',[
        move('arcane-orbit',58,63,'The spinning hub lights its open side and pulls inward.','Keep to the dark cross of the outer stonework.'),
        move('silk-field',65,58,'Two spindles pull a set of fine lines tight along the rock.','Wait behind the spool until the low lines go dark.'),
        move('piston-strike',73,69,'The suspended center arm arrests at the upper stop.','Leave the marked center line before the long arm drops.')
      ],[[0,1.34,-.04,.79,.75,.63,'6d746d'],[0,1.15,.36,.51,.51,.20,'aab08f',6],
        [0,1.76,-.038,.49,.76,.29,'8d957f'],[0,2.23,.03,.68,.34,.29,'9da68d'],
        [0,.67,-.39,.74,.29,.35,'7d7767']],
      [[.35,.36,-.11,.25,.70,.34,'656b63',1],[.49,1.22,.055,.25,.58,.32,'7b856e',2],
        [.64,1.51,.24,.28,.16,.24,'b7a779',4]]),
    encounter('verdant-spillway-shepherd','Verdant Spillway Shepherd','boss','twin-harbors','harbors-west-quay',[.65,2.24],7,
      'harbors-west-quay','spillway-stone-whistle',[
        move('chain-sweep',56,62,'The hooked bough drops over the front rim and starts to turn.','Step beyond the front sweep or stand behind the raised trunk.'),
        move('lantern-flare',63,60,'A dark cap opens and reflected light runs along the spillway.','Leave the narrow lit strip beside the low rock.'),
        move('ward-pulse',57,66,'The bent branches touch and the clear central zone darkens.','Leave the marked outer ring before it flashes.')
      ],[[0,.97,-.10,.85,.54,.78,'657b64'],[0,1.47,.16,.63,.78,.47,'7a8e72'],
        [0,1.81,.43,.58,.34,.35,'9ca286'],[0,1.61,.65,.38,.24,.23,'617359'],
        [0,.74,-.56,.31,.29,.53,'71836a',2]],
      [[.35,.37,-.35,.24,.69,.26,'556e58',1],[.31,.34,.32,.23,.64,.21,'798c70',2],
        [.43,1.96,.28,.27,.42,.17,'abac88',4]]),
    encounter('sunspire-dune-furnace','Sunspire Dune Furnace','boss','lattice-sound','lattice-breakwater',[.91,1.86],8,
      'lattice-breakwater','dune-furnace-brace',[
        move('lantern-flare',60,63,'The fire-door slats glow in a thin vertical opening.','Move off the marked axis before both layers flare.'),
        move('chain-ring',55,62,'The three feet close inward and the gravel edge brightens.','Back outside the marked square before the gravel ring clears.'),
        move('overhead-cleave',69,72,'The upper hatch tilts forward and shadows the near path.','Stand beyond the hatch reach while the shoulder catches.')
      ],[[0,.74,-.06,1.24,.68,1.04,'8e7868'],[0,1.29,-.05,.98,.67,.83,'a38c70'],
        [0,1.69,-.078,.55,.27,.61,'b59371'],[0,1.07,.51,.63,.52,.13,'66584c'],
        [0,1.10,.63,.46,.25,.06,'e7aa68',6]],
      [[.52,.31,-.31,.31,.58,.33,'827362',1],[.47,.28,.37,.29,.48,.28,'957f6a',2],
        [.44,1.344,.43,.16,.54,.20,'ab8d69',4]]),
    encounter('moonmist-lanternstag','Moonmist Lanternstag','boss','skyroot-fork','skyroot-crescent',[.74,2.51],7,
      'skyroot-crescent','lanternstag-crescent-tine',[
        move('aimed-volley',64,58,'Three tips flare above the forked crest before they line up.','Step behind the base of the crescent and leave the three lit lines.'),
        move('snap-lunge',46,52,'The muzzle reaches forward and the hind hooves set for a short snap.','Leave the first cell and cross only after the head lifts.'),
        move('vault-stomp',68,72,'The lowered antlers cast an outer square of dull points.','Wait outside that square until the hooves settle.')
      ],[[0,.98,-.26,.87,.57,1.0,'68676c'],[0,1.42,.22,.46,.80,.41,'8b817e'],
        [0,1.74,.48,.46,.39,.40,'a19991'],[0,1.61,.78,.37,.20,.28,'8b8178'],
        [0,.94,-.85,.22,.19,.39,'706b73',2]],
      [[.32,.33,-.40,.21,.59,.23,'625f66',1],[.32,.31,.30,.21,.57,.22,'7e7372',2],
        [.28,2.13,.42,.16,.71,.21,'b8a9a0'],[.44,2.27,.40,.23,.19,.31,'c7b7a1']]),
    encounter('astral-orbit-bell','Astral Orbit Bell','boss','lockwater-courts','locks-second-court',[.68,2.29],8,
      'locks-second-court','orbit-bell-inner-clapper',[
        move('arcane-orbit',65,65,'The hanging tones climb and leave separate lights in a wheel.','Use the center gap or retreat past the outer lights.'),
        move('chain-ring',56,59,'The lower rim points toward the square the bell will shade.','Stay outside the marked rim shadow until the lower rim brightens again.'),
        move('rune-bolt',53,61,'One brass tone faces the lower court and shines a thin line.','Step outside the narrow line before the single tone sounds.')
      ],[[0,1.56,.02,1.02,.82,.86,'897d9e'],[0,2.03,.02,.59,.47,.54,'aa9daf'],
        [0,1.13,.02,.95,.14,.81,'c2ae9b'],[0,.82,.04,.27,.54,.28,'8e7794',6],
        [0,.55,.04,.39,.16,.35,'9885a1',2]],
      [[.37,.64,-.27,.21,.49,.21,'8f839c',4],[.38,.69,.25,.18,.47,.22,'a193aa',4],
        [.48,1.16,.03,.22,.20,.48,'9e8ca5',2]]),
    encounter('hollowstone-cracked-gate','Hollowstone Cracked Gate','boss','whiteglass-loom','loom-upper-eye',[.79,2.52],7,
      'loom-upper-eye','cracked-gate-hinge',[
        move('heavy-sweep',56,68,'The left stone block tilts and exposes the horizontal hinge.','Step out of the front lane before the block passes.'),
        move('straight-charge',66,64,'The opening in the gate closes and both feet point at the clear strip.','Move fully out of the straight lane while the hinges lock.'),
        move('crystal-fan',63,71,'The exposed frame fills with small lights following the break in the gate.','Keep away from the expanding three-part pattern.')
      ],[[0,1.94,-.08,1.23,.47,.46,'7e8c90'],[0,2.25,-.07,.65,.42,.33,'a1b2af'],
        [0,1.69,.24,.28,.40,.14,'94b5ae',6],[-.38,1.29,.13,.36,.58,.32,'68878b',-2],
        [.34,1.33,-.22,.58,.55,.26,'7a9298',2]],
      [[.44,.67,-.07,.36,1.30,.45,'6b7f84',1],[.43,.105,.10,.43,.17,.46,'788183',1]]),

    encounter('lattice-gate-whelp','Lattice Gate Whelp','miniboss','lattice-sound','sound-sill',[.49,1.16],6,
      'sound-sill','gate-whelp-spur',[
        move('snap-lunge',42,49,'The sill whelp looks straight along its low, braced jaw.','Leave the closest rock as its forelegs settle.'),
        move('rune-bolt',52,54,'A line of lighter scales opens at the top of the snout.','Step off the single line before its tip lights.')
      ],[[0,.58,-.17,.53,.43,.66,'768083'],[0,.71,.25,.42,.39,.33,'a1a49a'],
        [0,.66,.46,.32,.13,.21,'8a8e81'],[0,.68,-.58,.12,.16,.34,'78817b',2]],
      [[.24,.23,-.30,.16,.41,.19,'626b69',1],[.25,.24,.25,.17,.41,.20,'727d7a',2],
        [.19,.993,.25,.094,.21,.12,'b3baab']]),
    encounter('terrace-stone-homing','Terrace Homing Stone','miniboss','terrace-pilgrimage','pilgrim-court',[.58,1.54],7,
      'pilgrim-court','homing-stone-datum',[
        move('piston-strike',57,53,'The hanging weight aligns with one stair mark and stops.','Move to the side lane before the long straight strike.'),
        move('arcane-orbit',53,59,'A few detached stones circle the lower frame at eye height.','Wait in the gap between the lit diagonal marks.')
      ],[[0,1.11,-.10,.72,.56,.55,'8f8a77'],[0,.73,.23,.40,.44,.39,'aea288'],
        [0,1.02,.43,.24,.18,.11,'d2bf96',6],[0,.39,-.05,.61,.30,.37,'77796c']],
      [[.33,.21,.03,.25,.38,.28,'636b65',1],[.41,1.11,.19,.22,.37,.29,'a69c7d',2]]),
    encounter('four-gates-shelf-rake','Four Gates Shelf Rake','miniboss','four-gates','gates-south-wall',[.63,1.70],6,
      'gates-south-wall','shelf-rake-knuckle',[
        move('chain-sweep',56,56,'The broad shallow prongs turn inward above the first stone.','Move well back from the three front rows.'),
        move('overhead-cleave',60,62,'Both outer prongs hinge upward and shadow the passage.','Take the open side while the prongs are above the path.')
      ],[[0,.84,-.15,.68,.49,.58,'7a827e'],[0,1.23,.20,.46,.51,.42,'919894'],
        [0,1.03,.49,.52,.16,.36,'a6a28a'],[0,.64,-.44,.53,.17,.25,'6c7975']],
      [[.29,.34,-.25,.25,.62,.23,'707674',1],[.35,1.37,.31,.18,.57,.22,'a8a68f',2],
        [.48,1.19,.49,.18,.21,.42,'b4ae91',2]]),
    encounter('sundial-needle-eye','Sundial Needle Eye','miniboss','sundial-reach','sundial-last-glow',[.41,1.69],6,
      'sundial-last-glow','needle-eye-lens',[
        move('rune-bolt',51,55,'A single bright spot centers in the eye and stops moving.','Step out of the thin line before it locks.'),
        move('ward-pulse',56,57,'The eye drops near the lower stand and draws a square shadow.','Keep outside the bright square until the eye rises again.')
      ],[[0,1.17,.00,.69,.58,.41,'9b8b78'],[0,1.21,.23,.40,.33,.18,'b6aa8f'],
        [0,1.24,.35,.19,.23,.09,'dcc18b',6],[0,.70,-.04,.28,.42,.31,'84785f'],
        [0,1.51,-.13,.21,.28,.30,'a2977b']],
      [[.24,.24,.04,.17,.45,.19,'766e62',1],[.3,.94,-.11,.16,.38,.17,'947f67',2]]),
    encounter('lockwater-sill-slipper','Lockwater Sill Slipper','miniboss','lockwater-courts','locks-tailrace',[.62,1.02],6,
      'locks-tailrace','sill-slipper-shell-runner',[
        move('low-pounce',44,54,'The flat shell lifts at its forward edge and holds near the ground.','Wait past the second cell or move to the side.'),
        move('dragging-swipe',52,57,'The rear runner stays down while the nearer foot marks a swipe.','Keep clear of the close front rows until the runner lifts.')
      ],[[0,.495,-.13,.83,.54,.74,'74877b'],[0,.78,-.17,.66,.36,.57,'a5b19b'],
        [0,.43,.40,.55,.21,.38,'829881'],[0,.34,.67,.31,.14,.24,'778674']],
      [[.45,.171,-.23,.23,.31,.26,'66796f',1],[.42,.147,.18,.22,.25,.23,'809687',2]]),
    encounter('highwater-heel-hook','Highwater Heel Hook','miniboss','highwater-bend','highwater-high-bowl',[.53,1.82],7,
      'highwater-high-bowl','heel-hook-outwash-peg',[
        move('guarded-lunge',49,57,'The hooked heel lifts and the long back straightens.','Use the open side rather than the marked forward channel.'),
        move('chain-ring',57,62,'Small hooks dig into the floor at the rim of a light square.','Wait beyond the two marked blocks of the ring.')
      ],[[0,1.07,-.16,.49,.39,.63,'7d968a'],[0,1.34,.22,.35,.48,.32,'9fafa1'],
        [0,1.55,.42,.35,.31,.26,'aeb9a5'],[0,.86,-.55,.17,.25,.34,'7c9389',2]],
      [[.18,.42,-.21,.17,.78,.21,'6b887c',1],[.18,.125,-.05,.19,.19,.32,'89a68f',1],
        [.31,1.18,.36,.19,.43,.19,'b1b7a1',2]]),
    encounter('blackecho-mineral-moth','Blackecho Mineral Moth','miniboss','blackecho-passage','echo-lintel',[.51,1.21],6,
      'echo-lintel','mineral-moth-rib',[
        move('crystal-fan',53,59,'The outer wings open into a wide fan of prill marks.','Stay out of the widest lit row or retreat behind its axis.'),
        move('silk-field',55,56,'Strands appear low while both antennae cross.','Move behind the body before the strands reach the floor.')
      ],[[0,.67,-.07,.40,.43,.74,'6e687d'],[0,.81,.36,.37,.34,.28,'978aa0'],
        [0,.69,.55,.21,.14,.24,'b3a4b4'],[0,.52,-.57,.21,.26,.35,'7e748d',2]],
      [[.38,.74,.03,.60,.07,.41,'a695ae',4],[.68,.68,-.20,.31,.054,.27,'7e738d',4],
        [.13,.993,.45,.07,.22,.14,'c6b2c7',2]]),
    encounter('storm-east-clamp','Storm East Clamp','miniboss','storm-outworks','storm-east-face',[.64,1.4],7,
      'storm-east-face','east-clamp-jaw-plate',[
        move('piston-strike',56,59,'One gate jaw and its seam extend straight outward.','Leave the straight reach before the clamp closes.'),
        move('bone-slam',53,54,'Two little feet draw together and expose the close ring.','Keep out of the near square while the rails reset.')
      ],[[0,.75,-.06,.83,.64,.69,'6f817f'],[0,1.10,-.04,.61,.51,.47,'90a39d'],
        [0,.83,.43,.50,.23,.40,'a1a69a'],[0,.741,.73,.24,.14,.30,'788f88']],
      [[.34,.25,-.21,.23,.46,.24,'65726d',1],[.41,.72,.29,.28,.43,.24,'899d95',2],
        [.43,.86,.55,.21,.27,.29,'aeb6a6',4]]),
    encounter('three-sills-signal-guard','Three Sills Signal Guard','miniboss','three-sills','sills-open-crown',[.53,1.93],7,
      'sills-open-crown','signal-guard-lamp-seal',[
        move('lantern-flare',59,59,'A recessed signal cover opens and points downhill.','Move clear of the exposed forward strip while it illuminates.'),
        move('overhead-cleave',55,64,'The guard lifts its uneven upper shield over the rim.','Move to the open side before the shield drops.')
      ],[[0,.97,-.08,.61,.65,.57,'849281'],[0,1.49,.20,.45,.47,.33,'9aa591'],
        [0,1.77,.15,.70,.23,.36,'b2b78e'],[0,1.43,.41,.28,.23,.07,'d3c08c',6]],
      [[.25,.35,-.05,.21,.66,.28,'6e7b73',1],[.36,1.11,.11,.25,.54,.29,'8d9c88',2],
        [.30,1.59,.32,.19,.38,.21,'a7ad89',2]]),
    encounter('tidebreak-iron-scree','Tidebreak Iron Scree','miniboss','tidebreak','tidebreak-outer-bowl',[.67,1.13],7,
      'tidebreak-outer-bowl','iron-scree-sorting-pin',[
        move('straight-charge',65,62,'The gravel mass settles into a straight back-and-forth track.','Leave the intended line before the long rush.'),
        move('ward-pulse',51,58,'Fine pieces draw inward and mark a square around the mass.','Wait beyond the marked square before approaching again.')
      ],[[0,.63,-.16,.91,.56,.70,'8c7c67'],[0,.92,-.19,.67,.32,.53,'a48a70'],
        [0,.63,.37,.65,.36,.47,'967c68'],[0,.50,.60,.39,.17,.28,'7d6c63']],
      [[.40,.24,-.25,.25,.44,.27,'776e5e',1],[.37,.23,.23,.26,.43,.26,'937e6d',2],
        [.31,.91,.12,.19,.33,.31,'b19978']]),
    encounter('oldstone-split-alarm','Oldstone Split Alarm','miniboss','oldstone-signal','signal-hinge',[.53,2.04],7,
      'signal-hinge','split-alarm-lever',[
        move('aimed-volley',63,59,'Two sounders swing forward and cast a row of three pale marks.','Move well clear of the marked signal lanes.'),
        move('snap-lunge',46,54,'An idle lower arm snaps to attention beside the visitor.','Give the nearest cell room until the arm settles.')
      ],[[0,1.19,-.14,.62,.61,.49,'858783'],[0,1.69,.22,.61,.54,.47,'a4a299'],
        [0,1.76,.57,.39,.12,.27,'bea98c',6],[0,.74,-.16,.46,.29,.42,'6f7a78']],
      [[.25,.37,-.07,.20,.69,.27,'707970',1],[.45,1.36,.06,.28,.62,.31,'969a89',2],
        [.51,1.76,.19,.30,.31,.38,'ada58e',4]])
  ];
}

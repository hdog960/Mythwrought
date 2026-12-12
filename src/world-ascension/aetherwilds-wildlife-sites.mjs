import { batch2Intent } from '../aetherwilds/native-batch-two.mjs';
import { batch3Intent } from '../aetherwilds/native-batch-three.mjs';
import { batch4Intent } from '../aetherwilds/native-batch-four.mjs';
import { batch5Intent } from '../aetherwilds/native-batch-five.mjs';
import { batch6Intent } from '../aetherwilds/native-batch-six.mjs';
import { batch7Intent } from '../aetherwilds/native-batch-seven.mjs';
import { batch8Intent } from '../aetherwilds/native-batch-eight.mjs';
import { batch9Intent } from '../aetherwilds/native-batch-nine.mjs';
import { batch10Intent } from '../aetherwilds/native-batch-ten.mjs';

// Natural seed 19 sites from the durable terrain survey. Use original source intent and authored model IDs.
const batchTwoSites = [
  ['aw:root-tortoise', 'rabbit', [-2146.5, 41, -1747.5]],
  ['aw:hollow-bough', 'thornwraith', [-2299.5, 34, -1825.5]],
  ['aw:cap-waddler', 'chicken', [-1918.5, 38, -1564.5]],
  ['aw:mycelial-lurker', 'giant-spider', [-1914.5, 38, -1625.5]],
  ['aw:veil-moth', 'cloudfinch', [-864.5, 35, -652.5], [1, 2]],
  ['aw:bog-sentinel', 'thornwraith', [-748.5, 32, -747.5]],
  ['aw:glass-grazer', 'sheep', [-2007.5, 30, -2463.5]],
  ['aw:facet-stinger', 'giant-spider', [-1919.5, 27, -2423.5]],
  ['aw:sand-sailer', 'fox', [-2329.5, 23, -2305.5]],
  ['aw:suncrest-hunter', 'ashfang', [-2226.5, 36, -2417.5]],
];

const batchThreeSites = [
  ['aw:dewback', 'rabbit', [-2010.5, 32, -2004.5]],
  ['aw:bramble-kite', 'harpy', [-1969.5, 38, -2092.5], [1, 2]],
  ['aw:acorn-burrower', 'fox', [-2300.5, 35, -1755.5]],
  ['aw:branch-scythe', 'thornwraith', [-2319.5, 37, -1869.5]],
  ['aw:puff-shepherd', 'sheep', [-1992.5, 42, -1538.5]],
  ['aw:gill-ripper', 'giant-spider', [-2042.5, 43, -1638.5]],
  ['aw:mist-crawler', 'fox', [-857.5, 19, -602.5]],
  ['aw:lament-owl', 'harpy', [-751.5, 21, -618.5], [2, 3]],
  ['aw:opal-skipper', 'rabbit', [-1956.5, 36, -2535.5]],
  ['aw:quartz-bastion', 'hollowbound', [-1895.5, 32, -2516.5]],
  ['aw:dune-piper', 'rabbit', [-2359.5, 23, -2269.5]],
  ['aw:sable-jackal', 'sandstalker', [-2290.5, 25, -2433.5]],
];

const batchFourSites = [
  ['aw:clover-doe', 'deer', [-2014.5, 29, -2050.5]],
  ['aw:gale-mantis', 'thornwraith', [-2022.5, 29, -1964.5]],
  ['aw:bark-marmot', 'fox', [-2225.5, 46, -1791.5]],
  ['aw:root-hook', 'thornwraith', [-2267.5, 45, -1931.5]],
  ['aw:spore-tender', 'chicken', [-2022.5, 33, -1564.5]],
  ['aw:cap-ram', 'ashfang', [-1886.5, 41, -1590.5]],
  ['aw:lantern-slug', 'mossback', [-728.5, 26, -653.5]],
  ['aw:fen-hook', 'hollowbound', [-896.5, 35, -602.5]],
  ['aw:mirror-finch', 'cloudfinch', [-2027.5, 39, -2543.5], [1, 2]],
  ['aw:prism-drill', 'shardmaw', [-1883.5, 31, -2447.5]],
  ['aw:sand-tumbler', 'rabbit', [-2376.5, 36, -2438.5]],
  ['aw:sun-claw', 'sandstalker', [-2376.5, 29, -2312.5]],
];

const batchFiveSites = [
  ['aw:wind-hare', 'rabbit', [-1898.5, 32, -2034.5]],
  ['aw:meadow-stalker', 'briarlurker', [-1885.5, 29, -2104.5]],
  ['aw:canopy-vole', 'fox', [-2203.5, 42, -1735.5]],
  ['aw:bough-breaker', 'troll', [-2323.5, 34, -1786.5]],
  ['aw:cap-beetle', 'chicken', [-1996.5, 44, -1498.5]],
  ['aw:spore-warden', 'thornwraith', [-2058.5, 35, -1549.5]],
  ['aw:fog-moth', 'cloudfinch', [-720.5, 19, -691.5], [1, 2]],
  ['aw:grave-hound', 'sandstalker', [-716.5, 29, -770.5]],
  ['aw:opal-crab', 'mossback', [-1871.5, 36, -2567.5]],
  ['aw:shard-kestrel', 'harpy', [-2043.5, 41, -2502.5], [1, 2]],
  ['aw:amber-gecko', 'fox', [-2247.5, 32, -2453.5]],
  ['aw:dune-hammer', 'ashfang', [-2196.5, 36, -2453.5]],
];

const batchSixSites = [
  ['aw:dew-finch', 'cloudfinch', [-1926.5, 30, -1964.5], [1, 2]],
  ['aw:vine-pouncer', 'ashfang', [-1935.5, 33, -2112.5]],
  ['aw:sap-snail', 'mossback', [-2331.5, 32, -1727.5]],
  ['aw:root-borer', 'shardmaw', [-2351.5, 49, -1967.5]],
  ['aw:spore-ray', 'cloudfinch', [-1886.5, 47, -1539.5], [1, 2]],
  ['aw:mold-mauler', 'troll', [-2046.5, 44, -1594.5]],
  ['aw:veil-newt', 'mossback', [-815.5, 20, -590.5]],
  ['aw:hollow-reaper', 'hollowbound', [-712.5, 20, -600.5]],
  ['aw:crystal-lynx', 'fox', [-1986.5, 31, -2559.5]],
  ['aw:opal-scorpion', 'giant-spider', [-1863.5, 31, -2482.5]],
  ['aw:sun-lark', 'cloudfinch', [-2232.5, 29, -2378.5], [1, 2]],
  ['aw:sand-basilisk', 'sandstalker', [-2339.5, 34, -2461.5]],
];

const batchSevenSites = [
  ['aw:cloud-marmot', 'fox', [-1989.5, 31, -1940.5]],
  ['aw:thorn-ram', 'ashfang', [-2050.5, 33, -2035.5]],
  ['aw:canopy-gecko', 'fox', [-2351.5, 51, -1916.5]],
  ['aw:bark-sentinel', 'thornwraith', [-2272.5, 26, -1711.5]],
  ['aw:cap-skater', 'chicken', [-1870.5, 33, -1486.5]],
  ['aw:spore-slinger', 'gloomcrawler', [-1908.5, 27, -1478.5]],
  ['aw:mist-wisp', 'moonmoth', [-708.5, 25, -730.5]],
  ['aw:marsh-claw', 'briarlurker', [-787.5, 22, -558.5]],
  ['aw:lumen-moth', 'moonmoth', [-2060.5, 44, -2579.5], [1, 2]],
  ['aw:facet-ram', 'stoneclaw', [-2067.5, 38, -2463.5]],
  ['aw:dune-mouse', 'rabbit', [-2376.5, 36, -2381.5]],
  ['aw:sun-vulture', 'harpy', [-2400.5, 28, -2342.5], [1, 2]],
];

const batchEightSites = [
  ['aw:meadow-pika', 'rabbit', [-1875.5, 37, -1940.5]],
  ['aw:gale-harrier', 'harpy', [-2051.5, 35, -2120.5], [1, 2]],
  ['aw:sap-frog', 'sunskipper', [-2339.5, 33, -1829.5]],
  ['aw:elder-hookbeak', 'harpy', [-2282.5, 42, -1967.5], [3, 4]],
  ['aw:jelly-grazer', 'sheep', [-1846.5, 42, -1576.5]],
  ['aw:mycelium-crawler', 'gloomcrawler', [-2078.5, 31, -1458.5]],
  ['aw:marsh-midge', 'moonmoth', [-924.5, 35, -562.5], [1, 2]],
  ['aw:crypt-crawler', 'giant-spider', [-691.5, 18, -558.5]],
  ['aw:opal-otter', 'mossback', [-1948.5, 37, -2575.5]],
  ['aw:lumen-stag', 'gargoyle', [-1859.5, 33, -2405.5]],
  ['aw:sun-tortoise', 'mossback', [-2400.5, 40, -2240.5]],
  ['aw:bone-hyena', 'sandstalker', [-2412.5, 40, -2453.5]],
];

const batchNineSites = [
  ['aw:petal-mole', 'fox', [-1870.5, 33, -2062.5]],
  ['aw:wind-wolf', 'ashfang', [-2054.5, 33, -1994.5]],
  ['aw:sap-moth', 'cloudfinch', [-2133.5, 34, -1703.5], [1, 2]],
  ['aw:root-bear', 'troll', [-2231.5, 36, -1695.5]],
  ['aw:cap-skipper', 'sunskipper', [-1959.5, 25, -1478.5]],
  ['aw:spore-centipede', 'giant-spider', [-1997.5, 33, -1458.5]],
  ['aw:fen-turtle', 'mossback', [-837.5, 22, -550.5]],
  ['aw:veil-stag', 'hollowbound', [-750.5, 18, -574.5]],
  ['aw:crystal-swift', 'cloudfinch', [-2083.5, 41, -2509.5], [1, 2]],
  ['aw:facet-golem', 'stoneclaw', [-1839.5, 37, -2446.5]],
  ['aw:dune-jerboa', 'rabbit', [-2168.5, 34, -2424.5]],
  ['aw:sun-scorpion', 'sandstalker', [-2376.5, 31, -2489.5]],
];

const batchTenSites = [
  ['aw:silk-antelope', 'deer', [-2054.5, 36, -1940.5]],
  ['aw:storm-weasel', 'sandstalker', [-1862.5, 39, -2016.5]],
  ['aw:petal-viper', 'briarlurker', [-1945.5, 38, -1924.5]],
  ['aw:bough-pika', 'rabbit', [-2359.5, 37, -1768.5]],
  ['aw:sap-jaw', 'shardmaw', [-2181.5, 34, -1691.5]],
  ['aw:canopy-lurker', 'giant-spider', [-2363.5, 36, -1697.5]],
  ['aw:puff-hopper', 'rabbit', [-1854.5, 52, -1622.5]],
  ['aw:gill-lantern', 'chicken', [-1974.5, 40, -1630.5]],
  ['aw:mold-crusher', 'troll', [-2094.5, 23, -1621.5]],
  ['aw:mist-vole', 'fox', [-684.5, 18, -640.5]],
  ['aw:veil-heron', 'reedwhisker', [-680.5, 24, -698.5]],
  ['aw:eclipse-hound', 'ashfang', [-672.5, 23, -595.5]],
  ['aw:lumen-ibex', 'frosthorn', [-2027.5, 38, -2603.5]],
  ['aw:quartz-mantis', 'thornwraith', [-2099.5, 40, -2564.5]],
  ['aw:aurora-wyrm', 'gargoyle', [-2095.5, 48, -2623.5], [4, 5]],
  ['aw:sun-gazelle', 'deer', [-2400.5, 32, -2279.5]],
  ['aw:sand-grouse', 'cloudfinch', [-2424.5, 40, -2390.5], [2, 3]],
  ['aw:titan-jackal', 'ashfang', [-2415.5, 36, -2501.5]],
];

export const NATIVE_HABITAT_GROUPS = [
  { sites: batchTwoSites, intent: batch2Intent },
  { sites: batchThreeSites, intent: batch3Intent },
  { sites: batchFourSites, intent: batch4Intent },
  { sites: batchFiveSites, intent: batch5Intent },
  { sites: batchSixSites, intent: batch6Intent },
  { sites: batchSevenSites, intent: batch7Intent },
  { sites: batchEightSites, intent: batch8Intent },
  { sites: batchNineSites, intent: batch9Intent },
  { sites: batchTenSites, intent: batch10Intent },
];

// S12 same-ID Frostlarch hearth relocation. Frozen S11 source remains unchanged.
import {SPECS} from './session11-new-houses.mjs';
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
export function getBuilder5Session12EffectiveHouses(){return SPECS.map(s=>compileM2ArchitecturalSpec(s.biome==='snow'&&s.index===16?{...s,fixtures:s.fixtures.map(f=>f.asset==='pack4:064'&&f.x===28&&f.z===29?{...f,x:31}:f)}:s));}

// FD10/FD11 model admission for the original live renderer. No spawn or encounter authority.
// Keep the encounter IDs and boss archetype IDs unchanged; no new natural species.
import {model} from '../../mob-preview/models.mjs';
import {FD_SPECIES} from './encounters.mjs';
import {FD_BOSSES} from './bosses.mjs';
import {buildMimicCoffer,dungeonModelAuthors} from './creature-content.mjs';
import {bossModelAuthors} from './boss-models.mjs';

export function createDungeonRenderModels(){
  const regular=dungeonModelAuthors(FD_SPECIES),boss=bossModelAuthors();
  const expected=[...FD_SPECIES,...FD_BOSSES].map(s=>s.id);
  if(new Set(expected).size!==expected.length||
     Object.keys(regular).length!==FD_SPECIES.length||
     Object.keys(boss).length!==FD_BOSSES.length)throw Error('Dungeon model roster mismatch');
  const authors={...regular,...boss};
  if(Object.keys(authors).length!==expected.length||expected.some(id=>typeof authors[id]!=='function'))
    throw Error('Missing Dungeon model author');
  return Object.freeze(Object.fromEntries(expected.map(id=>[id,model(authors[id])])));
}

export function createMimicCofferModel() {
  const spec = FD_SPECIES.find(({ id }) => id === 'fd-species:dungeon-mimic');
  return model(box => buildMimicCoffer(box, spec));
}

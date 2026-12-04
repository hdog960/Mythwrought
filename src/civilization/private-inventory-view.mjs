import { catalog } from '../age-of-artifice/rm/catalog.mjs';
import { privateHandcraftRecipes } from '../age-of-integration/private-inventory-ports.mjs';

const materialNames = new Map(catalog.map(({ id, name }) => [id, name]));
const itemLabel = ({ itemId, quantity }) => `${quantity} × ${materialNames.get(itemId) ?? itemId}`;

export function mountPrivateInventory(root, inventory, craft) {
  const { ownerDocument: doc } = root;
  const section = doc.createElement('section');
  const title = doc.createElement('h2');
  const empty = doc.createElement('p');
  const items = doc.createElement('ul');
  const feedback = doc.createElement('p');
  const actions = doc.createElement('div');
  let crafting = false, current = inventory;
  section.id = 'civInventory';
  section.className = 'looksetting';
  section.setAttribute('aria-labelledby', 'civInventoryTitle');
  title.id = 'civInventoryTitle';
  title.className = 'audit-title';
  title.textContent = 'Inventory';
  empty.id = 'civInventoryEmpty';
  empty.textContent = 'No items yet.';
  feedback.setAttribute('role', 'status');
  section.append(title, empty, items, actions, feedback);
  root.querySelector(':scope > summary').after(section);

  const canAfford = recipe => recipe.ingredients.every(({ itemId, quantity }) =>
    (current?.stock[itemId] ?? 0) >= quantity);
  const controls = privateHandcraftRecipes.map((recipe, index) => {
    const row = doc.createElement('div');
    const button = doc.createElement('button');
    const requirements = doc.createElement('span');
    const outputName = recipe.outputs.map(({ itemId }) => materialNames.get(itemId)).join(', ');
    button.type = 'button';
    button.textContent = 'Craft ' + outputName;
    requirements.id = 'civHandcraftRequirements' + index;
    requirements.textContent = ' Needs ' + recipe.ingredients.map(itemLabel).join(', ');
    button.setAttribute('aria-describedby', requirements.id);
    row.append(button, requirements);
    actions.append(row);
    button.addEventListener('click', async () => {
      if (crafting || !canAfford(recipe)) return;
      crafting = true;
      refreshActions();
      feedback.textContent = 'Crafting ' + outputName + '…';
      try { feedback.textContent = await craft(recipe.id) ? 'Crafted ' + outputName + '.' : 'Crafting could not complete.'; }
      finally {
        crafting = false;
        refreshActions();
      }
    });
    return { recipe, button };
  });

  function refreshActions() {
    for (const { recipe, button } of controls) button.disabled = crafting || !canAfford(recipe);
  }
  function update(inventory) {
    current = inventory;
    const rows = Object.entries(current?.stock ?? {});
    refreshActions();
    empty.hidden = rows.length !== 0;
    items.hidden = rows.length === 0;
    items.replaceChildren(...rows.map(([id, quantity]) => {
      const item = doc.createElement('li');
      item.textContent = itemLabel({ itemId: id, quantity });
      return item;
    }));
  }
  update(inventory);
  return update;
}

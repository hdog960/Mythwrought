import { catalog } from '../age-of-artifice/rm/catalog.mjs';
import { privateHandcraftRecipe } from '../age-of-integration/private-inventory-ports.mjs';

const materialNames = new Map(catalog.map(({ id, name }) => [id, name]));

export function mountPrivateInventory(root, inventory, craft) {
  const { ownerDocument: doc } = root;
  const section = doc.createElement('section');
  const title = doc.createElement('h2');
  const empty = doc.createElement('p');
  const items = doc.createElement('ul');
  const button = doc.createElement('button');
  const feedback = doc.createElement('p');
  const [ingredient] = privateHandcraftRecipe.ingredients;
  const [output] = privateHandcraftRecipe.outputs;
  const outputName = materialNames.get(output.itemId);
  let crafting = false, canAfford = false;
  section.id = 'civInventory';
  section.className = 'looksetting';
  section.setAttribute('aria-labelledby', 'civInventoryTitle');
  title.id = 'civInventoryTitle';
  title.className = 'audit-title';
  title.textContent = 'Inventory';
  empty.id = 'civInventoryEmpty';
  empty.textContent = 'No items yet.';
  button.type = 'button';
  button.textContent = 'Craft ' + outputName;
  button.setAttribute('aria-describedby', 'civHandcraftRequirements');
  feedback.id = 'civHandcraftRequirements';
  feedback.setAttribute('role', 'status');
  feedback.textContent = 'Requires two Dry Twigs.';
  section.append(title, empty, items, button, feedback);
  root.querySelector(':scope > summary').after(section);

  button.addEventListener('click', async () => {
    if (!canAfford || crafting) return;
    crafting = true;
    button.disabled = true;
    feedback.textContent = 'Crafting ' + outputName + '…';
    try { feedback.textContent = await craft() ? 'Crafted ' + outputName + '.' : 'Crafting could not complete.'; }
    finally {
      crafting = false;
      button.disabled = !canAfford;
    }
  });

  function update(current) {
    const rows = Object.entries(current?.stock ?? {});
    canAfford = (current?.stock[ingredient.itemId] ?? 0) >= ingredient.quantity;
    button.disabled = crafting || !canAfford;
    empty.hidden = rows.length !== 0;
    items.hidden = rows.length === 0;
    items.replaceChildren(...rows.map(([id, quantity]) => {
      const item = doc.createElement('li');
      item.textContent = `${quantity} × ${materialNames.get(id) ?? id}`;
      return item;
    }));
  }
  update(inventory);
  return update;
}

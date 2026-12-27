import { privateHandcraftRecipes, privateInventoryItems } from '../age-of-integration/private-inventory-ports.mjs';
import { hasPrivateFishingKit } from './private-oasis-fishing.mjs';

export function mountPrivateInventory(root, inventory, craft, fishing, {
  id = 'civInventory', titleText = 'Inventory', items: catalog = privateInventoryItems, recipes = privateHandcraftRecipes,
  consumable, purse, stockGroup,
} = {}) {
  const { ownerDocument: doc } = root;
  const itemNames = new Map(catalog.map(({ id, name }) => [id, name]));
  const itemLabel = ({ itemId, quantity }) => `${quantity} × ${itemNames.get(itemId) ?? itemId}`;
  const section = doc.createElement('section');
  const title = doc.createElement('h2');
  const empty = doc.createElement('p');
  const items = doc.createElement('ul');
  const feedback = doc.createElement('p');
  const actions = doc.createElement('div');
  let crafting = false, eating = false, current = inventory;
  section.id = id;
  section.className = 'looksetting';
  section.setAttribute('aria-labelledby', id + 'Title');
  title.id = id + 'Title';
  title.className = 'audit-title';
  title.textContent = titleText;
  empty.id = id + 'Empty';
  empty.textContent = 'No items yet.';
  feedback.setAttribute('role', 'status');
  // Optional purse line: a host supplies the canonical balance and its currency label.
  const wallet = purse ? doc.createElement('p') : null;
  if (wallet) wallet.id = id + 'Purse';
  const groupedStock = stockGroup ? doc.createElement('section') : null;
  const groupedItems = groupedStock && doc.createElement('ul');
  const groupedIds = stockGroup && new Set(stockGroup.itemIds);
  if (groupedStock) {
    const heading = doc.createElement('h3');
    groupedStock.id = id + 'StockGroup';
    heading.id = groupedStock.id + 'Title';
    heading.textContent = stockGroup.label;
    groupedStock.setAttribute('aria-labelledby', heading.id);
    groupedStock.append(heading, groupedItems);
  }
  section.append(...[title, wallet, empty, groupedStock, items, actions, feedback].filter(Boolean));
  root.querySelector(':scope > summary').after(section);
  const equip = doc.createElement('button');
  if (fishing) {
    equip.type = 'button';
    items.after(equip);
    equip.addEventListener('click', () => {
      if (!hasPrivateFishingKit(current) || crafting) return;
      fishing.toggle();
      refreshActions();
    });
  }
  const nutrition = consumable ? doc.createElement('p') : null;
  const eat = consumable ? doc.createElement('button') : null;
  if (eat) {
    const name = itemNames.get(consumable.itemId);
    eat.type = 'button';
    eat.textContent = 'Eat ' + name;
    items.after(nutrition, eat);
    eat.addEventListener('click', async () => {
      if (eat.disabled) return;
      eating = true;
      refreshActions();
      try { feedback.textContent = await consumable.eat() ? 'Ate ' + name + '.' : name + ' could not be eaten.'; }
      catch { feedback.textContent = name + ' could not be eaten.'; }
      finally { eating = false; refreshActions(); }
    });
  }

  const canAfford = recipe => recipe.ingredients.every(({ itemId, quantity }) =>
    (current?.stock[itemId] ?? 0) >= quantity);
  const controls = recipes.map((recipe, index) => {
    const row = doc.createElement('div');
    const button = doc.createElement('button');
    const requirements = doc.createElement('span');
    const outputName = recipe.outputs.map(({ itemId }) => itemNames.get(itemId)).join(', ');
    button.type = 'button';
    button.textContent = 'Craft ' + outputName;
    requirements.id = (id === 'civInventory' ? 'civHandcraft' : id) + 'Requirements' + index;
    requirements.textContent = ' Needs ' + recipe.ingredients.map(itemLabel).join(', ');
    button.setAttribute('aria-describedby', requirements.id);
    row.append(button, requirements);
    actions.append(row);
    button.addEventListener('click', async () => {
      if (crafting || eating || !canAfford(recipe)) return;
      crafting = true;
      refreshActions();
      feedback.textContent = 'Crafting ' + outputName + '…';
      try {
        // A host may return a short status string, such as a payout, after a successful craft.
        const result = await craft(recipe.id);
        feedback.textContent = result ? 'Crafted ' + outputName + '.' + (typeof result === 'string' ? ' ' + result : '') :
          'Crafting could not complete.';
      }
      finally {
        crafting = false;
        refreshActions();
      }
    });
    return { recipe, button };
  });

  function refreshActions() {
    for (const { recipe, button } of controls) button.disabled = crafting || eating || !canAfford(recipe);
    if (fishing) {
      equip.hidden = !hasPrivateFishingKit(current);
      equip.disabled = equip.hidden || crafting;
      equip.textContent = fishing.equipped() ? 'Unequip Fishing Kit' : 'Equip Fishing Kit';
    }
    if (eat) {
      const { food, water } = consumable.read(), capacity = consumable.capacity;
      const percent = value => (Math.floor(value * 10000 / capacity) / 100).toFixed(2) + '%';
      nutrition.textContent = 'Food ' + percent(food) + ' · Water ' + percent(water);
      eat.hidden = !current?.stock[consumable.itemId];
      eat.disabled = eat.hidden || crafting || eating || food === capacity;
    }
  }
  function update(inventory) {
    current = inventory;
    if (wallet) {
      const units = purse.read();
      wallet.hidden = !Number.isSafeInteger(units);
      wallet.textContent = wallet.hidden ? '' : 'Purse: ' + units + ' ' + purse.label;
    }
    const stock = current?.stock ?? {};
    const useGroup = groupedStock && stock[stockGroup.requiredItem] > 0;
    const rows = [], groupedRows = [];
    for (const [itemId, quantity] of Object.entries(stock)) {
      const item = doc.createElement('li');
      item.textContent = itemLabel({ itemId, quantity });
      (useGroup && groupedIds.has(itemId) ? groupedRows : rows).push(item);
    }
    refreshActions();
    empty.hidden = rows.length !== 0 || groupedRows.length !== 0;
    if (groupedStock) {
      groupedStock.hidden = groupedRows.length === 0;
      groupedItems.replaceChildren(...groupedRows);
    }
    items.hidden = rows.length === 0;
    items.replaceChildren(...rows);
  }
  update(inventory);
  update.dispose = () => section.remove();
  update.refreshActions = refreshActions;
  return update;
}

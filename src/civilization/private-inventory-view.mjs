import { catalog } from '../age-of-artifice/rm/catalog.mjs';

const materialNames = new Map(catalog.map(({ id, name }) => [id, name]));

export function mountPrivateInventory(root, inventory) {
  const { ownerDocument: doc } = root;
  const section = doc.createElement('section');
  const title = doc.createElement('h2');
  const empty = doc.createElement('p');
  const items = doc.createElement('ul');
  section.id = 'civInventory';
  section.className = 'looksetting';
  section.setAttribute('aria-labelledby', 'civInventoryTitle');
  title.id = 'civInventoryTitle';
  title.className = 'audit-title';
  title.textContent = 'Inventory';
  empty.textContent = 'No items yet.';
  section.append(title, empty, items);
  root.querySelector(':scope > summary').after(section);

  function update(current) {
    const rows = Object.entries(current?.stock ?? {});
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

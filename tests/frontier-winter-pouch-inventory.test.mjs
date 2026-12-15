import assert from 'node:assert/strict';
import test from 'node:test';
import { mountPrivateInventory } from '../src/civilization/private-inventory-view.mjs';

function inventoryDocument() {
  const document = { createElement: tag => ({
    tag, children: [],
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    setAttribute(name, value) { this[name] = value; },
  }) };
  const summary = document.createElement('summary');
  const root = document.createElement('details');
  root.ownerDocument = document;
  root.querySelector = () => summary;
  summary.after = node => root.append(node);
  return root;
}

test('the Winter Handling Pouch organizes only exact reference stock and needs no inventory mutation', () => {
  const pouch = 'artifice:equipment:frontier-winter-handling-pouch';
  const cluster = 'artifice:material:frontier-rime-needle-cluster';
  const coldBloom = 'artifice:material:frontier-hollowstone-cold-bloom';
  const fiber = 'artifice:material:plant-fiber';
  const root = inventoryDocument();
  const stock = Object.freeze({ [fiber]: 1, [cluster]: 2, [coldBloom]: 1 });
  const options = {
    id: 'frontierInventory', recipes: [],
    stockGroup: { requiredItem: pouch, label: 'Winter Handling Pouch', itemIds: [cluster, coldBloom] },
  };
  const update = mountPrivateInventory(root, { stock }, null, null, options);
  const [menu] = root.children;
  const [group] = menu.children.filter(node => node.id === 'frontierInventoryStockGroup');
  const [heading, groupedItems] = group.children;
  const ordinary = menu.children.find(node => node.tag === 'ul');
  const labels = list => list.children.map(row => row.textContent);
  assert.equal(group.hidden, true);
  assert.deepEqual(labels(ordinary), ['1 × Plant Fiber', '2 × Rime Needle Cluster', '1 × Hollowstone Cold Bloom']);

  const carried = Object.freeze({ stock: Object.freeze({ ...stock, [pouch]: 1 }) });
  const bytes = JSON.stringify(carried);
  update(carried);
  assert.equal(group.hidden, false);
  assert.equal(group['aria-labelledby'], heading.id);
  assert.equal(heading.textContent, 'Winter Handling Pouch');
  assert.deepEqual(labels(groupedItems), ['2 × Rime Needle Cluster', '1 × Hollowstone Cold Bloom']);
  assert.deepEqual(labels(ordinary), ['1 × Plant Fiber', '1 × Winter Handling Pouch']);
  assert.equal(JSON.stringify(carried), bytes);

  update({ stock: { [pouch]: 1 } });
  assert.equal(group.hidden, true);
  assert.deepEqual(labels(groupedItems), []);
  assert.deepEqual(labels(ordinary), ['1 × Winter Handling Pouch']);

  update({ stock });
  assert.equal(group.hidden, true);
  assert.deepEqual(labels(ordinary), ['1 × Plant Fiber', '2 × Rime Needle Cluster', '1 × Hollowstone Cold Bloom']);
});

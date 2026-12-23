import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {stockRunner,townRunnerBytes} from '../tools/civilization/town-first-road-runner.mjs';

test('the Town runner is the stock runner with one literal changed',async()=>{
  const stock=await readFile(new URL('../'+stockRunner,import.meta.url)),town=townRunnerBytes(stock);
  assert.equal(town.length,stock.length-3);
  assert.deepEqual(Buffer.from(town.toString().replace("classification:'town'","classification:'village'")),stock);
  for(const other of [town,Buffer.concat([stock,Buffer.from("// classification:'village'")])])
    assert.throws(()=>townRunnerBytes(other),/no longer names one settlement class/);
});

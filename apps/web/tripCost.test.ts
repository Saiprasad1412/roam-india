import test from 'node:test'
import assert from 'node:assert/strict'
import {tripCost} from './src/features/tripCost'
test('complete trip calculator separates known estimated expenses from unknown',()=>{assert.deepEqual(tripCost(11998,['500','0','','1200','','','','']),{base:11998,extra:1700,total:13698,unknown:5});assert.equal(tripCost(11998,['-3','','','','','','','']),null);assert.equal(tripCost(11998,['1.5','','','','','','','']),null)})

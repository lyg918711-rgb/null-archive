import test from 'node:test';
import assert from 'node:assert/strict';
import {createLayout, HALF, CELL, SPAWN, PAGE, EXIT, CITY_WALL} from '../src/scenes/level0-layout.js';

const {blocked,walls} = createLayout();

test('Level 0 collision buckets match the walls and contain the player', () => {
  for (let n=-HALF; n<=HALF; n+=.5) {
    for (const edge of [-HALF,HALF]) {
      assert.ok(blocked(edge,n) && blocked(n,edge));
    }
  }
  for (const {x,z} of walls) assert.ok(blocked(x,z));
  for (let x=-HALF+1;x<HALF;x+=2) for(let z=-HALF+1;z<HALF;z+=2) {
    assert.equal(blocked(x,z),walls.some(w=>Math.abs(w.x-x)<w.w/2+.24 && Math.abs(w.z-z)<w.d/2+.24));
  }
});

test('Level 0 spawn connects to the page, exit and all 144 sectors on foot', () => {
  const size = HALF*4;
  const id = (x,z) => (z+HALF)*2*size+(x+HALF)*2;
  const seen = new Uint8Array(size*size);
  const queue = [id(SPAWN.x,SPAWN.z)];
  seen[queue[0]]=1;
  assert.ok(!blocked(SPAWN.x,SPAWN.z));
  const sectors = new Set();
  for (const k of queue) {
    const x = k%size/2-HALF, z = Math.floor(k/size)/2-HALF;
    sectors.add([Math.floor((x+HALF)/CELL), Math.floor((z+HALF)/CELL)].join(','));
    for (const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]) {
      const next=id(x+dx,z+dz);
      if (seen[next] || blocked(x+dx,z+dz)) continue;
      seen[next]=1;
      queue.push(next);
    }
  }
  assert.equal(seen[id(PAGE.x,PAGE.z)],1);
  assert.equal(seen[id(HALF-2,EXIT.z)],1);
  assert.equal(seen[id(CITY_WALL.x,-HALF+2)],1);
  assert.equal(sectors.size,144);
});

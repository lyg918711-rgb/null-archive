import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from 'three';
import { createPursuer } from '../src/scenes/pursuer.js';
import { nightWatch } from '../public/assets/level94-experience/night.js';
import { makeClockworkDoll } from '../public/assets/level94-experience/clockwork.js';
import { attendant } from '../public/assets/attendant.js';
import { placeProp, releaseProps } from '../src/scenes/props.js';

test('the shipped GLBs are self-contained, with the jellyfish skeleton and animation retained', async () => {
  for (const name of ['cabinet', 'lamp', 'computer', 'jelly']) {
    const bytes = await readFile(new URL('../public/assets/props/' + name + '.glb', import.meta.url));
    assert.equal(bytes.toString('ascii',0,4), 'glTF');
    assert.equal(bytes.readUInt32LE(4), 2);
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const gltf = JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    assert.ok(gltf.meshes.length > 0);
    for (const resource of [...gltf.buffers, ...gltf.images ?? []]) assert.equal(resource.uri, undefined);
    if (name === 'jelly') {
      assert.ok(gltf.skins.length);
      assert.ok(gltf.animations[0].channels.length);
    }
  }
});

test('prop fitting preserves author transforms and releases shared GPU resources once', () => {
  const mat = new T.MeshBasicMaterial({map:new T.Texture()});
  const m = new T.Mesh(new T.BoxGeometry(2,6,4),mat);
  m.scale.setScalar(.25);
  m.position.set(1,-2,6);
  const model = placeProp(m,7,1,-4,3,Math.PI/2);
  const bbox = new T.Box3().setFromObject(model,true);
  assert.ok(Math.abs(bbox.min.y-1) < .00001);
  assert.ok(Math.abs(bbox.getSize(new T.Vector3()).x-3) < .00001);
  assert.equal(m.scale.x,.25);
  model.add(m.clone());
  let count=0;
  for(const resource of [mat, mat.map, m.geometry])resource.addEventListener('dispose',()=>count++);
  releaseProps(model,[mat.map]);
  assert.equal(count,3);
});

test('the corridor pursuer stays grounded through a full stride and while idle', () => {
  const {root,advance}=createPursuer();
  for (let i=0;i<65;i++) {
    advance(i ? 2.1/64 : 0,1/60);
    const box=new T.Box3().setFromObject(root,true);
    assert.ok(box.min.y>-.12 && box.min.y<.15, 'feet at '+box.min.y);
    assert.ok(box.max.y>2.6 && box.max.y<3.7);
  }
  releaseProps(root);
});

test('the wind-up doll respects frame timing, shelter, terrain, capture and daytime', () => {
  const scene=new T.Scene(), update=nightWatch(scene);
  const player={x:0,z:0,fy:2,yaw:0};
  let caught=0, ticks=0;
  const state={player,enabled:true,hidden:false,frame:0,terrain:()=>2,blocked:()=>true,
    say(){},caught(){caught++;},click(){ticks++;}};
  const doll=scene.children[0];
  update(state);
  assert.equal(doll.visible,false);
  state.blocked=()=>false;
  update({...state,frame:1});
  const start=doll.position.clone();
  assert.equal(start.y,2);
  update({...state,frame:2});
  assert.ok(doll.position.z>start.z);
  const next=doll.position.clone();
  update({...state,frame:2});
  assert.ok(doll.position.equals(next));
  assert.equal(ticks,1);
  update({...state,frame:3,hidden:true});
  assert.equal(doll.visible,false);
  assert.equal(caught,0);
  for(let frame=4;frame<90&&!caught;frame++)update({...state,frame});
  assert.equal(caught,1);
  update({...state,frame:91,enabled:false});
  assert.equal(doll.visible,false);
  releaseProps(scene);
});

test('joint details stay batched and finite for both pursuers and both hosts', () => {
  const actors=[createPursuer().root,makeClockworkDoll().doll,
    attendant(0,0,0).root,attendant(0,0,0,true).root];
  for(const actor of actors){
    let meshes=0;
    actor.traverse(node=>{
      if(!node.isMesh)return;
      meshes++;
      const g=node.geometry;
      for(const attr of ['position','normal','color']){
        const a=g.attributes[attr];
        if(attr==='color'&&!node.material.vertexColors)continue;
        assert.equal(a.count,g.attributes.position.count);
        assert.ok(a.array.every(Number.isFinite));
      }
      if(g.index)assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    });
    assert.ok(meshes>0&&meshes<=32,actor.name+' has '+meshes+' meshes');
    releaseProps(actor);
  }
});

test('the corridor pursuer reaches forward at short range and relaxes again', () => {
  const {root,advance}=createPursuer();
  const arm=root.getObjectByName('shoulder.R');
  const idle=arm.rotation.x;
  advance(0,0,1.6);
  assert.ok(arm.rotation.x<idle-.8);
  advance(0,0,8);
  assert.equal(arm.rotation.x,idle);
  releaseProps(root);
});

test('the clockwork key advances only with steps and the contact shadow follows a slope', () => {
  const {doll,pose}=makeClockworkDoll();
  const key=doll.getObjectByName('winding-key'),pelvis=doll.getObjectByName('pelvis');
  for(let frame=1;frame<=6;frame++){
    const angle=key.rotation.z;
    pose(.24,frame,5);
    assert.ok(key.rotation.z<angle);
    const bounds=new T.Box3().setFromObject(pelvis,true);
    assert.ok(Math.abs(bounds.min.y)<.012,'support foot is at '+bounds.min.y);
  }
  const angle=key.rotation.z;
  const ground=(x,z)=>2+.11*x-.08*z;
  doll.position.set(1,ground(1,3),3);
  doll.rotation.y=.67;
  pose(0,7,2,ground);
  assert.equal(key.rotation.z,angle);
  const shadow=doll.getObjectByName('contact-shadow');
  const xyz=shadow.geometry.attributes.position;
  for(let i=0;i<xyz.count;i++){
    const p=shadow.localToWorld(new T.Vector3().fromBufferAttribute(xyz,i));
    assert.ok(Math.abs(p.y-ground(p.x,p.z)-shadow.position.y)<1e-6);
  }
  releaseProps(doll);
});

test('only the party host waves when approached', () => {
  for(const party of [true,false]){
    const {root,track}=attendant(0,0,0,party);
    const arm=root.getObjectByName('sleeve.1');
    const low=arm.rotation.z;
    track({x:2,z:2},1);
    assert.equal(arm.rotation.z>low+1,party);
    assert.ok(root.getObjectByName('head').rotation.y>0);
    track({x:0,z:10},2);
    assert.equal(arm.rotation.z,low);
    releaseProps(root);
  }
});

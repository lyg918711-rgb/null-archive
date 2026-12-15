// Offline asset preparation. Run from the project root with node .model-tools/build.mjs.
import fs from 'node:fs';
import {unzipSync} from '../node_modules/three/examples/jsm/libs/fflate.module.js';
import {NodeIO, getBounds} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplify, join, flatten, weld, prune, textureCompress, quantize, dedup} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import {build} from 'esbuild';

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;
const dir='public/assets/props';
fs.mkdirSync(dir,{recursive:true});
const credits=[];
for(const [id,name,ratio,res] of [
 ['cabinet','antique_apothecary_cabinet',.024,512],
 ['lamp','decorated_wedding_lamp_animated',.16,512],
 ['computer','retro-computer',1,1024],
 ['jelly','crystal_jellyfish_leptomedusae',1,512]
]){
 const files=unzipSync(fs.readFileSync('新建文件夹/'+name+'.zip'));
 const license=new TextDecoder().decode(files['license.txt']).trim();
 credits.push(id+'.glb\n'+license);
 const json=JSON.parse(new TextDecoder().decode(files['scene.gltf']));
 if(id==='computer'){
   const mat=json.materials[0];
   mat.pbrMetallicRoughness={baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.76};
   delete mat.extensions;delete json.extensionsUsed;
 }
 const doc=await io.readJSON({json,resources:files});
 const root=doc.getRoot();
 if(id==='lamp'){
   for(const a of root.listAnimations())a.dispose();
   // Keep the central pendant. Discard the detached ornaments of the exploded animation.
   const meshes=root.listMeshes();
   for(const n of root.listNodes())if([2,3,4,11,26,27,28,29,32].includes(meshes.indexOf(n.getMesh())))n.setMesh(null);
 }
 if(id!=='jelly'){
   for(const cam of root.listCameras())cam.dispose();
   await doc.transform(prune(),dedup(),flatten(),join(),weld());
   if(ratio<1)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio,error:.012}));
   await doc.transform(quantize({quantizePosition:14,quantizeNormal:10}),prune());
 }
 await doc.transform(textureCompress({encoder:sharp,resize:[res,res],targetFormat:'webp',quality:88}));
 const data=await io.writeBinary(doc);
 fs.writeFileSync(dir+'/'+id+'.glb',data);
 const faces=root.listMeshes().flatMap(m=>m.listPrimitives()).reduce((n,p)=>n+p.getIndices().getCount()/3,0);
 console.log(id,Math.round(data.byteLength/1024)+'KB',faces,'triangles',getBounds(root.listScenes()[0]));
}
fs.writeFileSync(dir+'/credits.txt','NULL ARCHIVE / CC BY 4.0\nModels converted to GLB, scaled and optimized. Cabinet and lamp simplified, lamp animation removed. Materials and lighting adapted for each room.\n\n'+credits.join('\n\n')+'\n');
await build({entryPoints:['node_modules/three/examples/jsm/loaders/GLTFLoader.js'],format:'esm',bundle:true,minify:true,external:['three'],banner:{js:'/*! Three.js GLTFLoader and BufferGeometryUtils, MIT. See three-license.txt */'},outfile:dir+'/loader.js'});
fs.copyFileSync('node_modules/three/LICENSE',dir+'/three-license.txt');


import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Fit an imported object to a floor or table. Keep the authored transforms
// intact because quantized geometry depends on the scale of its parent.
export function placeProp(root, x, base, z, width, angle=0, height, depth){
  const pivot=new T.Group();
  pivot.add(root);
  pivot.rotation.y=angle;
  const bounds=new T.Box3().setFromObject(pivot,true);
  const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  const fit=new T.Group(),scale=width/size.x;
  fit.add(pivot);
  fit.scale.set(scale,height?height/size.y:scale,depth?depth/size.z:scale);
  fit.position.set(x-center.x*scale,base-bounds.min.y*fit.scale.y,z-center.z*fit.scale.z);
  return fit;
}

export function releaseProps(root,extra=[]){
  const resources=new Set(extra);
  root.traverse(node=>{
    if(node.geometry)resources.add(node.geometry);
    if(node.isInstancedMesh||node.isReflector)resources.add(node);
    for(const mat of [].concat(node.material||[])){
      resources.add(mat);
      for(const value of Object.values(mat))if(value?.isTexture)resources.add(value);
    }
  });
  for(const item of resources)item.dispose();
}

export function propLoader(scene){
  let disposed=false;
  const loader=new GLTFLoader();
  function load(name,configure){
    loader.load('/assets/props/'+name+'.glb',({scene:root})=>{
      if(disposed)return releaseProps(root);
      const model=configure(root);
      model.name=name;
      scene.add(model);
    },undefined,error=>console.warn('Model unavailable:',name,error));
  }
  return {load,dispose(extra){disposed=true;releaseProps(scene,extra);}};
}

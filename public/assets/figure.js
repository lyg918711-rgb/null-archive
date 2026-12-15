import * as T from 'three';
export function joint(parent,name,x,y,z){
  const g=new T.Group();
  g.name=name; g.position.set(x,y,z); parent.add(g);
  return g;
}

// All detail attached to the same rigid part is baked into one indexed mesh.
// Kept independent of the add-on loaders for the standalone, embedded levels.
export function sculpt(material){
  const batches=new Map(), pose=new T.Object3D(), normalMatrix=new T.Matrix3();
  const p=new T.Vector3(), n=new T.Vector3(), tint=new T.Color();
  const bead=new T.SphereGeometry(1,12,8), oval=new T.SphereGeometry(1,28,18);
  const cube=new T.BoxGeometry();
  const paint=material??new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.11});
  function add(parent,geo,color,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    if(!batches.has(parent))batches.set(parent,{xyz:[],normals:[],rgb:[],indices:[]});
    const {xyz,normals,rgb,indices}=batches.get(parent),base=xyz.length/3;
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz,'YXZ');
    pose.updateMatrix();normalMatrix.getNormalMatrix(pose.matrix);
    const {position,normal}=geo.attributes;
    const dynamic=typeof color==='function';
    if(!dynamic)tint.set(color);
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i);
      if(dynamic)tint.set(color(p.x,p.y,p.z,i));
      p.applyMatrix4(pose.matrix);
      n.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix);
      xyz.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);rgb.push(tint.r,tint.g,tint.b);
    }
    if(geo.index)for(const i of geo.index.array)indices.push(base+i);
    else for(let i=0;i<position.count;i++)indices.push(base+i);
  }
  function ball(parent,c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
    add(parent,Math.max(w,h,d)>.12?oval:bead,c,x,y,z,w,h,d,rx,ry,rz);
  }
  function box(parent,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    add(parent,cube,c,x,y,z,w,h,d,rx,ry,rz);
  }
  function ring(parent,c,x,y,z,r,t,rx=0,ry=0,rz=0,aspect=1){
    add(parent,new T.TorusGeometry(r,t,7,r>.1?36:22),c,x,y,z,1,aspect,1,rx,ry,rz);
  }
  // Cross sections from bottom to top: height, X/Z radii, local Z and X offsets.
  function loft(parent,c,profiles,steps=24){
    const vectors=[],faces=[];
    for(let j=0;j<profiles.length;j++){
      const [y,w,d=w,z=0,x=0]=profiles[j];
      for(let i=0;i<steps;i++){
        const a=i*Math.PI*2/steps;
        vectors.push(x+w*Math.sin(a),y,z+d*Math.cos(a));
        if(!j)continue;
        const k=(j-1)*steps+i,l=(j-1)*steps+(i+1)%steps;
        faces.push(k,l,k+steps,l,l+steps,k+steps);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vectors,3));
    g.setIndex(faces);g.computeVertexNormals();add(parent,g,c);
  }
  function cord(parent,c,r,points,segments=12,end=r,sides=7){
    const path=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)));
    const g=new T.TubeGeometry(path,segments,r,sides);
    if(end!==r){
      const v=g.attributes.position;
      for(let i=0;i<=segments;i++){
        const center=path.getPointAt(i/segments),scale=T.MathUtils.lerp(1,end/r,i/segments);
        for(let j=0;j<=sides;j++){
          const k=i*(sides+1)+j;
          p.fromBufferAttribute(v,k).sub(center).multiplyScalar(scale).add(center);
          v.setXYZ(k,p.x,p.y,p.z);
        }
      }
      g.computeVertexNormals();
    }
    add(parent,g,c);
  }
  function finish(){
    for(const [bone,{xyz,normals,rgb,indices}] of batches){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setIndex(indices);
      bone.add(new T.Mesh(g,paint));
    }
    batches.clear();
  }
  return {add,ball,box,loft,ring,cord,finish};
}

// Vertex alpha keeps the contact patch soft without a shadow map or texture.
export function contactShadow(parent,width,depth){
  const geo=new T.PlaneGeometry(width,depth,12,14).rotateX(-Math.PI/2);
  const v=geo.attributes.position,colors=[];
  for(let i=0;i<v.count;i++){
    const r=Math.hypot(v.getX(i)*2/width,v.getZ(i)*2/depth);
    colors.push(1,1,1,1-T.MathUtils.smoothstep(r,.13,1));
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  const patch=new T.Mesh(geo,new T.MeshBasicMaterial({
    vertexColors:true,color:0x030108,transparent:true,opacity:.65,depthWrite:false
  }));
  patch.position.y=.014;
  patch.name='contact-shadow';
  parent.add(patch);
  return v;
}

// Bones point down their local Y axis. Solve the knee and cancel its pitch at
// the ankle so a planted shoe stays flat through the entire support phase.
export function placeLeg({hip,knee,ankle},down,forward,roll=0){
  const a=-knee.position.y,b=-ankle.position.y;
  const d=T.MathUtils.clamp(Math.hypot(down,forward),Math.abs(a-b)+1e-5,a+b-1e-5);
  hip.rotation.x=-Math.atan2(forward,down)-Math.acos((d*d+a*a-b*b)/(2*a*d));
  knee.rotation.x=Math.acos((d*d-a*a-b*b)/(2*a*b));
  ankle.rotation.x=-hip.rotation.x-knee.rotation.x+roll;
}

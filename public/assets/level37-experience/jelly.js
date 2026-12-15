import * as T from 'three';

// Work in bind-pose coordinates so the luminous canals flex with the bell.
function bioluminescence(mat,time){
  const tentacles=mat.name.includes('tentacle');
  mat.customProgramCacheKey=()=>tentacles?'filaments':'canals';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.beat=time;
    shader.vertexShader='varying vec3 jellyLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\njellyLocal=position;');
    shader.fragmentShader='varying vec3 jellyLocal; uniform float beat;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      float r=length(jellyLocal.xz);
      float wave=pow(max(0.,cos(beat*2.7+jellyLocal.y*2.1)),6.);
      ${tentacles?`
      float tail=1.-smoothstep(2.4,9.,-jellyLocal.y);
      diffuseColor.rgb+=vec3(.14,.61,.82)*(.13+wave)*tail;
      diffuseColor.a*=.88+.49*wave;
      `:`
      float theta=atan(jellyLocal.z,jellyLocal.x+.0001);
      float vein=pow(max(0.,cos(24.*theta)),9.)*smoothstep(.16,.63,r);
      float edge=exp(-abs(jellyLocal.y)*10.);
      float dots=pow(max(0.,cos(48.*theta)),4.)*edge;
      diffuseColor.rgb+=vec3(.19,.68,.99)*(.11+.8*vein+.35*edge+wave*.5)+vec3(1.,.83,.55)*dots;
      diffuseColor.a+=.026+.12*vein+.16*dots;
      `}
      diffuseColor.a=clamp(diffuseColor.a,0.,1.);
      `);
  };
}

// Independent skeletons let the bells contract out of phase. Props stay clear
// of the two submerged doorways and never affect the swimming collision grid.
export function createJellies(scene){
  const school=[];
  let requested=false;
  async function populate(){
    const {GLTFLoader}=await import('../props/loader.js');
    const loader=new GLTFLoader();
    const response=await fetch('../props/jelly.glb');
    if(!response.ok)throw new Error('jelly.glb '+response.status);
    const data=await response.arrayBuffer();
    for(const [x,y,z,scale,phase] of [[35,-2.1,54.45,.155,0],[48,-3,51.4,.21,2.5],[54,-6.6,57,.32,4.1]]){
      const {scene:body,animations}=await loader.parseAsync(data,'');
      const mixer=new T.AnimationMixer(body);
      const beat={value:phase};
      mixer.clipAction(animations[0]).play();
      mixer.setTime(phase);
      body.traverse(o=>{
        if(!o.isMesh)return;
        o.frustumCulled=false;
        o.material.depthWrite=false;
        bioluminescence(o.material,beat);
        o.material.color.multiply(new T.Color(0x8cdfff)).multiplyScalar(1.6);
      });
      body.scale.setScalar(scale);
      const pivot=new T.Group();
      pivot.add(body);
      pivot.position.set(x,y,z);
      scene.add(pivot);
      school.push({pivot,mixer,beat,x,y,z,phase});
    }
  }
  return (player,dt,t,high)=>{
    if(!requested&&player.z>34&&player.x<75){
      requested=true;
      populate().catch(error=>console.warn('Deep water model unavailable',error));
    }
    for(const {pivot,mixer,beat,x,y,z,phase} of school){
      pivot.visible=player.eye<0&&Math.hypot(x-player.x,z-player.z)<(high?21:12);
      if(!pivot.visible)continue;
      mixer.update(dt*.83);
      beat.value+=dt;
      const a=t*.34+phase;
      pivot.position.set(x+.64*Math.sin(a),y+.46*Math.sin(a*.76),z+.45*Math.cos(a));
      pivot.rotation.set(.1*Math.sin(a),a+.7,.85+.14*Math.cos(a));
    }
  };
}

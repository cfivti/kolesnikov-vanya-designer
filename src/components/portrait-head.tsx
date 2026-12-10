'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {appearancePhase,createOrbitPose,holdOrbitPose,stepOrbit,SWAP_GLITCH_MS,showCyberModel} from './avatar-motion';
import type {AvatarStyle} from './avatar-motion';

export default function PortraitHead({modelStyle='auto'}:{modelStyle?:AvatarStyle}){
 const canvas=useRef<HTMLCanvasElement>(null),controls=useRef({...createOrbitPose(),hover:false,energy:0,lastMove:0,x:0,y:0,burst:0,burstStart:0,variant:0,lastBurst:0,dirty:true,reduced:false,pointerId:-1});
 const [ready,setReady]=useState(false),[error,setError]=useState(false);
 const [cyberReady,setCyberReady]=useState(false),[cyberError,setCyberError]=useState(false);
 const chosenStyle=useRef<AvatarStyle>(modelStyle);
 useEffect(()=>{chosenStyle.current=modelStyle;controls.current.dirty=true},[modelStyle]);
 useEffect(()=>{
  const el=canvas.current;if(!el)return;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({canvas:el,alpha:true,antialias:true});}catch{setError(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  renderer.setClearColor(0xffffff,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new THREE.Scene(),pivot=new THREE.Group();scene.add(pivot);
  const camera=new THREE.OrthographicCamera(-.6,.6,.6,-.6,.01,20);camera.position.set(0,0,3);camera.lookAt(0,0,0);
  // Restore the Metallica version's modeling light and shaded volume.
  scene.add(new THREE.HemisphereLight(0xffffff,0xb5ada5,2.1));
  const key=new THREE.DirectionalLight(0xfff4e9,2.5);key.position.set(-2,3,4);scene.add(key);
  const fill=new THREE.DirectionalLight(0xe3efff,1.2);fill.position.set(3,1,2);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xffffff,1.5);rim.position.set(1,2,-3);scene.add(rim);
  // Post-process the live 3D frame: animated vertical fragments with the supplied blue palette.
  const target=new THREE.WebGLRenderTarget(1,1,{depthBuffer:true});
  const postScene=new THREE.Scene(),postCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const postMaterial=new THREE.ShaderMaterial({
   uniforms:{frame:{value:target.texture},tick:{value:0},reveal:{value:1},strength:{value:1},duration:{value:.78},variant:{value:0},warp:{value:0},motionTime:{value:0}},depthTest:false,depthWrite:false,
   vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform sampler2D frame;uniform float tick;uniform float reveal;uniform float strength;uniform float duration;uniform float variant;uniform float warp;uniform float motionTime;varying vec2 uv0;
    float hash(float n){return fract(sin(n)*43758.5453);}
    vec3 palette(float n){
     float i=floor(n*5.);
     if(i<1.)return vec3(0.,3.,24.)/255.;
     if(i<2.)return vec3(0.,22.,108.)/255.;
     if(i<3.)return vec3(0.,56.,180.)/255.;
     if(i<4.)return vec3(35.,125.,218.)/255.;
     return vec3(116.,178.,224.)/255.;
    }
    vec4 sampleFrame(vec2 p){
     // Torn, duplicated facial bands react to drag speed, not idle hover.
     float t=floor(motionTime*28.);
     float wave=sin(p.x*31.+t)*.018+sin(p.x*79.-t*2.)*.007;
     float zone=step(.35+wave,p.y)*(1.-step(.72+wave,p.y));
     float strip=floor((p.y+wave)*17.);
     float jump=(hash(strip*19.+t)-.5)*.29;
     p.x+=zone*jump*warp;
     p.y+=zone*(step(.52,hash(strip+t))*.16-.06)*warp;
     float stretch=step(.7,hash(floor(p.x*35.)+t));
     p.y=mix(p.y,.53+(p.y-.53)*.35,stretch*warp*.65);
     return texture2D(frame,clamp(p,0.,1.));
    }
    void main(){
     if(variant>.5){
      // Long uninterrupted vertical strips, not pixel blocks or square regions.
      float lines=0.;float displacement=0.;float echo=0.;
      float t=floor(motionTime*45.);
      float count=2.+floor(hash(tick+2.)*5.);
      for(int i=0;i<7;i++){
       float id=float(i);float r=hash(tick+id*73.);
       float x=.17+hash(tick+id*11.)*.66;
       float width=.002+hash(tick+id*19.)*.012;
       float bottom=.03+hash(tick+id*31.)*.28;
       float top=min(.98,bottom+.35+hash(tick+id*47.)*.57);
       float blink=step(.23,hash(t+id*13.+tick));
       float line=(1.-step(width,abs(uv0.x-x)))*step(bottom,uv0.y)*(1.-step(top,uv0.y))*blink*step(id+.5,count);
       lines=max(lines,line);
       displacement+=line*(hash(t+id*23.)-.5)*(.035+r*.12);
       echo=max(echo,line*step(.55,r));
      }
      vec4 original=sampleFrame(uv0);
      vec2 displacedUV=uv0+vec2(0.,displacement);
      if(variant>4.5)displacedUV.y=mix(displacedUV.y,.5+(uv0.y-.5)*.45,lines);
      vec4 displaced=sampleFrame(clamp(displacedUV,0.,1.));
      gl_FragColor=mix(original,displaced,lines);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,sampleFrame(clamp(displacedUV+vec2(.012,0.),0.,1.)).rgb,echo*.35);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 ink=palette(.22+.42*hash(tick+t));
      float tint=variant<2.5?.8:(variant<4.5?.35:.15);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,ink,lines*tint);
      gl_FragColor.a=max(original.a,gl_FragColor.a);
      return;
     }
     // Stable vertical columns, with stepped packet loss and abrupt local jumps.
     float column=floor(uv0.x*76.);
     float seed=hash(column*17.+tick*37.);
     float segment=floor(uv0.y*12.+seed*3.);
     float chip=hash(column*31.+segment*13.+tick);
     // Outside columns settle first; upper/head fragments finish 100 ms later.
     float center=1.-clamp(abs(uv0.x-.5)*2.,0.,1.);
     float head=smoothstep(.32,.68,uv0.y);
     float delay=.16*center+(.1/duration)*head;
     // Hard cuts with clean-frame pauses: no easing, sine motion or fades.
     float packetWindow=(1.-step(.14,reveal))
       +step(.23,reveal)*(1.-step(.34,reveal))
       +step(.48,reveal)*(1.-step(.60+delay,reveal));
     float envelope=clamp(packetWindow,0.,1.);
     // Local variants affect three narrow strips, never a solid line or rectangle.
     float anchor=.25+hash(tick+7.)*.5;
     float band1=1.-step(.014,abs(uv0.x-anchor));
     float band2=1.-step(.007,abs(uv0.x-anchor-.055));
     float band3=(1.-step(.009,abs(uv0.x-anchor+.07)))*step(.2,uv0.y)*(1.-step(.65,uv0.y));
     float zoneCenter=.16+hash(tick+43.)*.68;
     float zoneHeight=variant>3.5?.055:.13;
     float zone=1.-step(zoneHeight,abs(uv0.y-zoneCenter));
     float region=max(band1,max(band2,band3))*zone;
     if(variant>4.5)region=max(band1,band2)*(1.-step(.23,abs(uv0.y-zoneCenter)));
     if(variant>.5)envelope*=region;
     float selected=variant>.5?1.:step(.32,seed);
     float beat=floor(reveal*duration*19.);
     float packet=hash(floor(column/3.)*23.+beat*19.+tick);
     float kick=(floor(packet*5.)-2.)*.48;
     float stutter=.4+.6*step(.34,packet);
     float motion=kick*envelope*stutter;
     float shift=selected*(variant>.5?.016+seed*.035:.045+seed*.11)*motion*strength;
     shift=floor(shift*320.+.5)/320.;
     vec2 pixel=(floor(uv0*vec2(228.,320.))+.5)/vec2(228.,320.);
     vec2 uv=mix(uv0,pixel,selected*envelope)+vec2(0.,shift);
     float split=(.012+.028*chip)*envelope*strength*(.5+packet);
     if(variant>2.5&&variant<3.5)split*=1.8;
     else if(variant>.5)split*=.45;
     vec4 a=sampleFrame(clamp(uv+vec2(0.,split),0.,1.));
     vec4 b=sampleFrame(clamp(uv,0.,1.));
     vec4 c=sampleFrame(clamp(uv-vec2(0.,split),0.,1.));
     // A second, longer vertical afterimage gives the strips depth.
     vec4 trail=sampleFrame(clamp(uv+vec2(0.,split*2.6),0.,1.));
     float echo=max(max(a.a,c.a)*.65,trail.a*.28)*selected*envelope*strength;
     float fine=hash(column*53.+floor(uv0.y*180.)*17.+beat*11.);
     float dropout=step(.77,packet)*step(.45,chip);
     if((variant>1.5&&variant<2.5)||variant>3.5)dropout=step(.62,fine);
     b.a*=1.-selected*envelope*(.12+.78*dropout)*strength;
     float alpha=b.a+echo*(1.-b.a);
     gl_FragColor=vec4(b.rgb,alpha);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     // Palette is sRGB, applied after tone mapping. Never paint outside live geometry.
     vec3 ink=palette(chip);
     float pulse=.35+.65*step(.38,packet);
     float tint=step(variant>.5?.55:.58,variant>.5?fine:chip)*selected*envelope*pulse*strength;
     // Tint the entire live bust during the burst, then restore it column by column.
     float silhouette=envelope*strength*(.6+.4*step(.3,packet));
     float light=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
     vec3 bodyBlue=(vec3(0.,42.,151.)/255.)*(.55+.45*light);
     vec3 colored=mix(gl_FragColor.rgb,bodyBlue,silhouette);
     colored=mix(colored,ink,tint);
     gl_FragColor.rgb=(colored*b.a+ink*echo*(1.-b.a))/max(alpha,.001);
    }`
  });
  const postGeometry=new THREE.PlaneGeometry(2,2);postScene.add(new THREE.Mesh(postGeometry,postMaterial));
  let disposed=false,raf=0,loaded=false,shown=false,nextGlitch=performance.now()+1800,wasActive=false,introStart:number|null=null,nextFullGlitch=Infinity,nextFreeze=0,freezeUntil=0,frozenYaw=0,frozenPitch=0,warpSign=1;
  let baseModel:THREE.Group|null=null,cyberModel:THREE.Group|null=null,swapStart:number|null=null,nextCyber=Infinity,lastTime=0,lastDraw=0;
  let previousStyle=chosenStyle.current;
  const glasses:THREE.Material[]=[];
  const release=(root:THREE.Object3D)=>{const textures=new Set<THREE.Texture>();root.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);m.dispose();}}});textures.forEach(t=>t.dispose());};
  const prepareModel=(model:THREE.Group)=>{
   model.traverse(o=>{if(o instanceof THREE.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.name.includes('Glasses blink'))glasses.push(m)}});
   model.rotation.y=-Math.PI/2;
  };
  const loader=new GLTFLoader();
  loader.load('./ivan-cotton.glb?v=thin-rims-1',gltf=>{
   if(disposed){release(gltf.scene);return;}
   const model=gltf.scene;
   prepareModel(model);
   model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3());model.position.sub(center);pivot.add(model);
   baseModel=model;loaded=true;nextGlitch=Infinity;controls.current.dirty=true;
   // The alternate asset loads after the primary bust; failure never hides the primary.
   loader.load('./ivan-cyber.glb?v=thin-rims-1',alternate=>{
    if(disposed){release(alternate.scene);return;}
    cyberModel=alternate.scene;prepareModel(cyberModel);cyberModel.position.sub(center);cyberModel.visible=false;pivot.add(cyberModel);setCyberReady(true);controls.current.dirty=true;
   },undefined,()=>{if(!disposed)setCyberError(true)});
  },undefined,()=>{if(!disposed)setError(true);});
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);target.setSize(el.width,el.height);const aspect=w/h,half=Math.max(.515,.375/aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();controls.current.dirty=true;};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const mq=matchMedia('(prefers-reduced-motion: reduce)'),preference=()=>{controls.current.reduced=mq.matches;controls.current.dirty=true;};preference();mq.addEventListener('change',preference);
  const draw=(now:number)=>{if(disposed)return;raf=requestAnimationFrame(draw);const dt=lastTime?(now-lastTime)/1000:0;lastTime=now;if(!loaded||document.hidden)return;const c=controls.current;
   if(introStart===null){introStart=now;nextGlitch=now+650;nextFullGlitch=now+13000+Math.random()*12000;nextCyber=now+22000+Math.random()*16000;nextFreeze=now+1000;c.variant=0;c.burstStart=now;c.burst=now+650;c.holdUntil=now+1200;}
   const style=chosenStyle.current;
   if(style!==previousStyle){previousStyle=style;swapStart=null;c.burst=0;nextCyber=now+22000+Math.random()*16000;c.dirty=true;}
   const orbitMoved=stepOrbit(c,now,dt,c.reduced);
   if(c.reduced&&swapStart!==null){swapStart=null;if(baseModel)baseModel.visible=true;if(cyberModel)cyberModel.visible=false;}
   const interacting=c.hover||c.down;
   // A rare forceful drag can also expose the alternate model; ordinary hover stays subtle.
   if(style==='auto'&&!c.reduced&&swapStart===null&&cyberModel&&now>=nextCyber&&c.down&&c.energy>.75&&now-c.lastMove<80){
    swapStart=now;nextCyber=now+45000+Math.random()*30000;nextFullGlitch=now+15000+Math.random()*12000;
   }
   // Stop small glitches immediately when hover/touch ends.
   if(!interacting&&c.variant>0)c.burst=0;
   if(!c.reduced&&swapStart===null&&now>=c.burst){
    if(interacting&&now>=nextGlitch){
     c.variant=1+Math.floor(Math.random()*6);c.burstStart=now;
     c.burst=now+90+Math.random()*60;nextGlitch=c.burst+50;
    }else if(!interacting&&now>=nextFullGlitch){
     c.variant=0;c.burstStart=now;c.burst=now+520;
     nextFullGlitch=c.burst+13000+Math.random()*12000;
     if(style==='auto'&&cyberModel&&now>=nextCyber){swapStart=now;nextCyber=now+45000+Math.random()*30000;}
    }
   }
   let swapping=false,swapProgress=0,automaticCyber=false;
   if(swapStart!==null&&baseModel&&cyberModel){
    const phase=appearancePhase(swapStart,now);
    automaticCyber=phase.cyber;
    swapping=phase.transition;swapProgress=phase.progress;
    if(phase.finished){swapStart=null;c.burst=0;c.dirty=true;}
   }
   if(baseModel&&cyberModel){
    const cyber=showCyberModel(style,automaticCyber,true);
    if(cyberModel.visible!==cyber)c.dirty=true;
    baseModel.visible=!cyber;cyberModel.visible=cyber;
   }
   if(!interacting||c.reduced){freezeUntil=0;nextFreeze=now+3000+Math.random()*3000;}
   else if(c.down&&c.energy>.4&&now-c.lastMove<150&&now>=nextFreeze){
    frozenYaw=c.yaw;frozenPitch=c.pitch;freezeUntil=now+140+Math.random()*80;
    warpSign=Math.random()>.5?1:-1;nextFreeze=freezeUntil+600+Math.random()*700;
   }
   const dragWarp=!c.reduced&&c.down?c.energy*Math.max(0,1.-(now-c.lastMove)/180):0;
   const hideGlasses=dragWarp>.35&&Math.floor(now/65)%5===0;
   glasses.forEach(m=>{m.visible=!hideGlasses});
   const frozen=!c.reduced&&now<freezeUntil;
   const active=!c.reduced&&(swapping||(swapStart===null&&now<c.burst)||frozen||dragWarp>.01);
   if(!c.dirty&&!active&&!wasActive&&!orbitMoved)return;
   // Calm auto-rotation needs only 30 fps; pointer input and glitches remain immediate.
   if(orbitMoved&&!c.dirty&&!active&&!wasActive&&now-lastDraw<1000/30)return;
   lastDraw=now;
   // Freeze the displayed pose, keep collecting drag input, then snap to the current pose.
   pivot.rotation.set(frozen?frozenPitch:c.pitch,frozen?frozenYaw:c.yaw,frozen?warpSign*.085:0);
   pivot.scale.set(frozen?1.12:1,frozen?.87:1,frozen?1.06:1);
   if(active){
    renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);
    postMaterial.uniforms.variant.value=swapping?0:c.variant;
    postMaterial.uniforms.warp.value=dragWarp;postMaterial.uniforms.motionTime.value=now*.001;
    postMaterial.uniforms.tick.value=Math.floor((swapping?swapStart!:c.burstStart)*.1);
    postMaterial.uniforms.reveal.value=swapping?swapProgress:Math.min(1,(now-c.burstStart)/Math.max(1,c.burst-c.burstStart));
    postMaterial.uniforms.strength.value=swapping?.85:(c.variant===0?.75:.65);
    postMaterial.uniforms.duration.value=swapping?SWAP_GLITCH_MS/1000:Math.max(.09,(c.burst-c.burstStart)/1000);
    renderer.render(postScene,postCamera);
   }else renderer.render(scene,camera);
   if(!shown){shown=true;setReady(true);}c.dirty=false;wasActive=active;
  };raf=requestAnimationFrame(draw);
  const lost=(e:Event)=>{e.preventDefault();setError(true);};el.addEventListener('webglcontextlost',lost);
  const visibility=()=>{lastTime=0;controls.current.dirty=true;};document.addEventListener('visibilitychange',visibility);
  return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();mq.removeEventListener('change',preference);el.removeEventListener('webglcontextlost',lost);document.removeEventListener('visibilitychange',visibility);release(pivot);target.dispose();postGeometry.dispose();postMaterial.dispose();renderer.dispose();};
 },[]);
 // Hover activates small line glitches; touch activates them only while held.
 const burst=()=>{controls.current.dirty=true};
 const releasePointer=()=>{const c=controls.current;if(c.down)holdOrbitPose(c,performance.now());c.pointerId=-1;c.energy=0;c.dirty=true;};
 return <div className="portrait avatar-stage">
  {error&&<span className="avatar-error" role="status">Не удалось загрузить 3D</span>}
  {modelStyle==='cyber'&&!cyberReady&&<span className="avatar-status" role="status">{cyberError?'Киберверсия не загрузилась. Обновите страницу.':'Загрузка киберверсии…'}</span>}
  <canvas ref={canvas} style={{visibility:ready&&!error?'visible':'hidden'}} tabIndex={0} role="img" aria-label="3D-бюст Вани медленно вращается. Вращайте мышкой, пальцем или стрелками. После отпускания — пауза и выравнивание наклона. Двойной клик возвращает исходный ракурс."
   onPointerEnter={e=>{if(e.pointerType!=='touch'){controls.current.hover=true;burst()}}}
   onPointerLeave={()=>{controls.current.hover=false;burst()}}
   onPointerDown={e=>{const c=controls.current;if(c.down||!e.isPrimary)return;c.down=true;c.returning=false;c.pointerId=e.pointerId;c.x=e.clientX;c.y=e.clientY;c.energy=0;e.currentTarget.setPointerCapture(e.pointerId);burst()}}
   onPointerMove={e=>{const c=controls.current;if(!c.down||c.pointerId!==e.pointerId)return;c.energy=Math.min(1,Math.hypot(e.clientX-c.x,e.clientY-c.y)/18);c.lastMove=performance.now();c.yaw+=(e.clientX-c.x)*.012;c.pitch=Math.max(-.65,Math.min(.65,c.pitch+(e.clientY-c.y)*.01));c.x=e.clientX;c.y=e.clientY;burst()}}
   onPointerUp={e=>{if(controls.current.pointerId!==e.pointerId)return;releasePointer();if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}}
   onPointerCancel={e=>{if(controls.current.pointerId!==e.pointerId)return;controls.current.hover=false;releasePointer()}}
   onLostPointerCapture={releasePointer}
   onDoubleClick={()=>{const c=controls.current;c.yaw=0;c.pitch=0;holdOrbitPose(c,performance.now());burst()}}
   onKeyDown={e=>{const c=controls.current;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home'){c.yaw=0;c.pitch=0}else if(e.key==='ArrowLeft')c.yaw-=.15;else if(e.key==='ArrowRight')c.yaw+=.15;else c.pitch=Math.max(-.65,Math.min(.65,c.pitch+(e.key==='ArrowUp'?-.1:.1)));holdOrbitPose(c,performance.now());burst()}}/>
 </div>
}

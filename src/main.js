import * as THREE from 'three';
import './style.css';
import { createDrivingAudio } from './audio/engineAudio.js';
import { createRoadSafety } from './vehicle/roadSafety.js';

// ASTERWAY — Passo Sera scenic-route prototype
const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa8c8d8);
scene.fog = new THREE.FogExp2(0xa8c8d8, 0.00165);
const camera = new THREE.PerspectiveCamera( sixtyFive(), innerWidth / innerHeight, 0.1, 2200 );
function sixtyFive(){ return 65; }
scene.add(new THREE.HemisphereLight(0xe6f4ff, 0x59634b, 2.1));
const sun = new THREE.DirectionalLight(0xffe4bd, 3.1);
sun.position.set(-180, 260, 100); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
sun.shadow.bias = -0.00015;
scene.add(sun);

// A winding mountain-pass route: a ribbon road following a smooth spline.
const routePoints = [
  [0,-520],[5,-420],[34,-330],[62,-245],[42,-165],[4,-95],[-36,-22],[-58,58],
  [-28,132],[28,198],[56,270],[24,342],[-26,410],[-12,490],[18,570]
].map(([x,z])=>new THREE.Vector3(x,0.35,z));
const route = new THREE.CatmullRomCurve3(routePoints,false,'catmullrom',0.22);
const ROAD_WIDTH = 11, SHOULDER = 1.45, SAMPLES = 520;
function frameAt(t){
  const p=route.getPointAt(THREE.MathUtils.clamp(t,0,1));
  const tangent=route.getTangentAt(THREE.MathUtils.clamp(t,0,1)).normalize();
  const side=new THREE.Vector3(tangent.z,0,-tangent.x).normalize();
  return {p,tangent,side};
}
function ribbon(width,yOffset,material,segments=SAMPLES){
  const positions=[],uvs=[],indices=[];
  for(let i=0;i<=segments;i++){
    const t=i/segments,{p,side}=frameAt(t),half=width/2;
    positions.push(p.x+side.x*half,p.y+yOffset,p.z+side.z*half,p.x-side.x*half,p.y+yOffset,p.z-side.z*half);
    uvs.push(0,t*80,1,t*80);
    if(i<segments){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
const grassMat=new THREE.MeshStandardMaterial({color:0x71865b,roughness:1});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(2600,2600),grassMat);
ground.rotation.x=-Math.PI/2;ground.position.y=-0.25;ground.receiveShadow=true;scene.add(ground);
const shoulderMat=new THREE.MeshStandardMaterial({color:0xb6aa91,roughness:1});
ribbon(ROAD_WIDTH+SHOULDER*2,0.005,shoulderMat);
const roadMat=new THREE.MeshStandardMaterial({color:0x30363a,roughness:0.94});
ribbon(ROAD_WIDTH,0.025,roadMat);
const edgeMat=new THREE.MeshStandardMaterial({color:0xf0e7ce,roughness:0.8});
for(const sideSign of [-1,1]){
  const edgeGeo=new THREE.BoxGeometry(0.16,0.035,1);
  for(let i=0;i<260;i++){
    const t=(i+0.5)/260,{p,tangent,side}=frameAt(t);
    const m=new THREE.Mesh(edgeGeo,edgeMat);
    m.position.set(p.x+side.x*sideSign*(ROAD_WIDTH/2-0.42),p.y+0.065,p.z+side.z*sideSign*(ROAD_WIDTH/2-0.42));
    m.rotation.y=Math.atan2(tangent.x,tangent.z);m.scale.z=route.getLength()/260*1.03;scene.add(m);
  }
}
// Broken centre markings, following every bend.
const dashMat=new THREE.MeshStandardMaterial({color:0xf4e5b7,emissive:0x211b0c,roughness:0.65});
for(let i=0;i<130;i++){
  const t=(i+0.5)/130,{p,tangent}=frameAt(t);
  const dash=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.045,route.getLength()/130*0.48),dashMat);
  dash.position.set(p.x,p.y+0.075,p.z);dash.rotation.y=Math.atan2(tangent.x,tangent.z);scene.add(dash);
}

// Alpine landscape layers: distant peaks, nearer rocky slopes and green foothills.
const rockMat=new THREE.MeshStandardMaterial({color:0x777d7b,roughness:1});
const snowMat=new THREE.MeshStandardMaterial({color:0xdce4e4,roughness:0.95});
const hillMats=[0x647b59,0x7d8c68,0x536b58,0x89917c].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
for(let i=0;i<42;i++){
  const side=i%2?1:-1,z=-650+i*31,x=side*(105+(i*37)%170),h=55+(i*19)%95;
  const hill=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),hillMats[i%hillMats.length]);
  hill.scale.set(65+(i%4)*18,h,80+(i%5)*15);hill.position.set(x,h*0.32,z);hill.rotation.y=i*0.7;hill.receiveShadow=true;scene.add(hill);
}
for(let i=0;i<25;i++){
  const side=i%2?1:-1,z=-680+i*55,x=side*(260+(i*53)%130),h=125+(i*23)%115;
  const peak=new THREE.Mesh(new THREE.ConeGeometry(75+(i%3)*22,h,7),rockMat);
  peak.position.set(x,h*0.42,z);peak.rotation.y=i*0.43;scene.add(peak);
  const cap=new THREE.Mesh(new THREE.ConeGeometry(38+(i%3)*10,h*0.34,7),snowMat);
  cap.position.set(x,h*0.84,z);cap.rotation.y=i*0.43;scene.add(cap);
}
const pineTrunk=new THREE.MeshStandardMaterial({color:0x59412e,roughness:1});
const pineLeaf=[0x244a3a,0x315d43,0x3c6848].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
const broadLeaf=[0x648253,0x82935f,0x526f4c].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
function addTree(x,z,scale=1,broad=false){
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16*scale,.25*scale,2.8*scale,7),pineTrunk);
  trunk.position.set(x,1.4*scale,z);trunk.castShadow=true;scene.add(trunk);
  if(broad){
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.35*scale,1),broadLeaf[Math.floor(Math.abs(x+z))%3]);
    crown.scale.set(1,1.25,1);crown.position.set(x,3.25*scale,z);crown.castShadow=true;scene.add(crown);
  }else{
    for(let j=0;j<3;j++){
      const crown=new THREE.Mesh(new THREE.ConeGeometry((1.5-j*.22)*scale,2.5*scale,7),pineLeaf[Math.floor(Math.abs(x+z+j))%3]);
      crown.position.set(x,(2.25+j*.78)*scale,z);crown.castShadow=true;scene.add(crown);
    }
  }
}
// Scatter trees away from the road so the route remains readable.
for(let i=0;i<280;i++){
  const t=((i*73)%997)/997,{p,side}=frameAt(t);
  const sign=i%2?1:-1,dist=17+(i*29)%70;
  addTree(p.x+side.x*sign*dist,p.z+side.z*sign*dist,0.72+((i*7)%55)/100,i%5===0);
}
// Roadside rock clusters and alpine boulders.
for(let i=0;i<110;i++){
  const t=((i*47)%991)/991,{p,side}=frameAt(t),sign=i%2?1:-1;
  const size=0.55+(i%7)*0.16;
  const b=new THREE.Mesh(new THREE.DodecahedronGeometry(size,0),rockMat);
  b.position.set(p.x+side.x*sign*(15+size),size*.45,p.z+side.z*sign*(9+size));
  b.rotation.set(i*.7,i*.4,i*.2);b.castShadow=true;scene.add(b);
}
// Timber guard rails, posts, and reflectors on exposed bends.
const railMat=new THREE.MeshStandardMaterial({color:0x70553b,roughness:0.82});
const postMat=new THREE.MeshStandardMaterial({color:0xddd5bd,roughness:0.8});
for(const sign of [-1,1]){
  for(let i=0;i<210;i++){
    const t=(i+0.5)/210,{p,tangent,side}=frameAt(t);
    const x=p.x+side.x*sign*7.15,z=p.z+side.z*sign*7.15;
    const post=new THREE.Mesh(new THREE.BoxGeometry(.13,.9,.13),postMat);
    post.position.set(x,.48,z);post.castShadow=true;scene.add(post);
    const rail=new THREE.Mesh(new THREE.BoxGeometry(.2,.22,route.getLength()/210*1.15),railMat);
    rail.position.set(x,1.0,z);rail.rotation.y=Math.atan2(tangent.x,tangent.z);rail.castShadow=true;scene.add(rail);
  }
}

// A detailed fictional ASTERWAY touring coupe, built from layered meshes.
const car=new THREE.Group();
const paint=new THREE.MeshPhysicalMaterial({color:0xb83f2f,metalness:.72,roughness:.23,clearcoat:1,clearcoatRoughness:.12});
const paintDark=new THREE.MeshStandardMaterial({color:0x762a24,metalness:.55,roughness:.3});
const glass=new THREE.MeshPhysicalMaterial({color:0x142630,metalness:.35,roughness:.12,clearcoat:1});
const rubber=new THREE.MeshStandardMaterial({color:0x111416,roughness:.9});
const chrome=new THREE.MeshStandardMaterial({color:0xaeb9ba,metalness:.85,roughness:.22});
const lampMat=new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffd58a,emissiveIntensity:2});
const tailMat=new THREE.MeshStandardMaterial({color:0xff3325,emissive:0xc51a12,emissiveIntensity:1.5});
function part(geo,mat,pos,group=car){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
part(new THREE.BoxGeometry(2.05,.48,4.35),paint,[0,.78,0]);
part(new THREE.BoxGeometry(1.96,.22,1.15),paint,[0,1.03,1.48]);
part(new THREE.BoxGeometry(1.92,.2,1.0),paintDark,[0,.62,-1.65]);
part(new THREE.BoxGeometry(1.58,.68,2.05),glass,[0,1.34,-.22]);
part(new THREE.BoxGeometry(1.68,.12,1.25),paint,[0,1.12,1.0]);
part(new THREE.BoxGeometry(1.68,.12,.75),paint,[0,1.1,-1.0]);
for(const x of [-.82,.82]){
  part(new THREE.BoxGeometry(.07,.52,1.45),paintDark,[x,1.35,-.2]);
  part(new THREE.BoxGeometry(.1,.1,.24),paint,[x*1.22,1.12,.28]);
  part(new THREE.BoxGeometry(.16,.12,.42),glass,[x*1.15,1.48,.15]);
  part(new THREE.BoxGeometry(.48,.12,.09),lampMat,[x*.72,.9,2.19]);
  part(new THREE.BoxGeometry(.42,.12,.08),tailMat,[x*.72,.9,-2.19]);
  part(new THREE.BoxGeometry(.12,.16,.12),chrome,[x*1.02,.55,1.5]);
}
part(new THREE.BoxGeometry(1.95,.16,.18),chrome,[0,.59,2.18]);
part(new THREE.BoxGeometry(1.95,.14,.16),chrome,[0,.6,-2.18]);
part(new THREE.BoxGeometry(1.55,.08,.3),paintDark,[0,1.38,-1.78]);
part(new THREE.BoxGeometry(1.6,.07,.12),paint,[0,1.68,-1.8]);
const wheels=[];
for(const x of [-1.04,1.04])for(const z of [-1.42,1.42]){
  const wheelGroup=new THREE.Group();wheelGroup.position.set(x,.43,z);car.add(wheelGroup);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.28,28),rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;wheelGroup.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.3,24),chrome);rim.rotation.z=Math.PI/2;wheelGroup.add(rim);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.315,16),paintDark);hub.rotation.z=Math.PI/2;wheelGroup.add(hub);
  for(let s=0;s<5;s++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.045,.42,.045),chrome);spoke.position.y=.0;spoke.rotation.x=s*Math.PI/5;spoke.position.x=.16;wheelGroup.add(spoke);}
  wheels.push(wheelGroup);
}
scene.add(car);
const start=frameAt(.025);car.position.set(start.p.x,.03,start.p.z);let heading=Math.atan2(start.tangent.x,start.tangent.z);car.rotation.y=heading;

// Driving, camera and settings.
const keys=new Set();let speed=0,cameraMode='chase',fpsLimit=60,lastFrame=0,frameInterval=1000/60;
const roadSafety=createRoadSafety(route,ROAD_WIDTH);
const drivingAudio=createDrivingAudio();
let lastBoundaryHit=0;
function resetCar(){const f=frameAt(.025);car.position.set(f.p.x,.03,f.p.z);heading=Math.atan2(f.tangent.x,f.tangent.z);car.rotation.y=heading;speed=0;}
const speedReadout=document.querySelector('#speed');
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k);drivingAudio.unlock();if(k==='r')resetCar();if(k==='escape')toggleSettings();if(k==='c')setCamera(cameraMode==='chase'?'hood':'chase');});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
document.querySelectorAll('[data-key]').forEach(button=>{const k=button.dataset.key;const down=e=>{e.preventDefault();keys.add(k);};const up=e=>{e.preventDefault();keys.delete(k);};button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointerleave',up);button.addEventListener('pointercancel',up);});
function toggleSettings(force){document.querySelector('#settings').classList.toggle('open',force??!document.querySelector('#settings').classList.contains('open'));}
document.querySelector('#openSettings').addEventListener('click',()=>toggleSettings(true));
document.querySelector('#closeSettings').addEventListener('click',()=>toggleSettings(false));
document.querySelector('#fps').addEventListener('change',e=>{fpsLimit=Number(e.target.value);frameInterval=fpsLimit?1000/fpsLimit:0;});
document.querySelector('#quality').addEventListener('change',e=>{const q=e.target.value;renderer.setPixelRatio(q==='low'?1:q==='medium'?1.4:Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=q!=='low';sun.shadow.mapSize.setScalar(q==='high'?2048:1024);renderer.setSize(innerWidth,innerHeight);});
document.querySelector('#camera').addEventListener('change',e=>setCamera(e.target.value));
function setCamera(mode){cameraMode=mode;document.querySelector('#camera').value=mode;}
// Dashboard navigation: driving starts only when the player chooses it.
const dashboard=document.querySelector('#dashboard');
document.querySelector('#startDrive').addEventListener('click',()=>{
  dashboard.classList.add('dashboard-hidden');
  document.querySelector('#hud').style.display='block';
  document.querySelector('#toast').textContent='PASSO SERA — stage preview';
});
document.querySelector('#dashboardSettings').addEventListener('click',()=>toggleSettings(true));
document.querySelectorAll('[data-scroll]').forEach(button=>{
  button.addEventListener('click',()=>{
    document.querySelectorAll('[data-scroll]').forEach(item=>item.classList.remove('nav-active'));
    button.classList.add('nav-active');
    const target=button.dataset.scroll;
    if(target==='maps')document.querySelector('#maps').scrollIntoView({behavior:'smooth',block:'center'});
    else if(target!=='home')document.querySelector('#toast').textContent=target.toUpperCase()+' — planned for a future update';
  });
});
document.querySelectorAll('.map-card').forEach(card=>{
  card.addEventListener('click',()=>{
    if(card.classList.contains('upcoming'))return;
    document.querySelectorAll('.map-card').forEach(item=>item.classList.remove('selected'));
    card.classList.add('selected');
    document.querySelector('.hero-caption strong').textContent='01 / '+card.dataset.map.toUpperCase();
  });
});
document.querySelector('#closeSettings').addEventListener('click',()=>{
  if(!dashboard.classList.contains('dashboard-hidden'))toggleSettings(false);
});
const clock=new THREE.Clock();
function animate(now){
  requestAnimationFrame(animate);if(frameInterval&&now-lastFrame<frameInterval)return;lastFrame=now;
  const dt=Math.min(clock.getDelta(),.04);
  const throttle=keys.has('w')||keys.has('arrowup'),reverse=keys.has('s')||keys.has('arrowdown');
  const left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright'),brake=keys.has(' ');
  if(throttle)speed+=17*dt;else if(reverse)speed-=21*dt;else speed*=Math.pow(.988,dt*60);
  if(brake)speed*=Math.pow(.87,dt*60);speed=THREE.MathUtils.clamp(speed,-16,52);
  const steer=THREE.MathUtils.clamp(Math.abs(speed)/15,.12,1);
  if(left)heading+=1.35*steer*dt*Math.sign(speed||1);if(right)heading-=1.35*steer*dt*Math.sign(speed||1);
  car.rotation.y=heading;car.position.x+=Math.sin(heading)*speed*dt;car.position.z+=Math.cos(heading)*speed*dt;
  const boundary=roadSafety(car.position,heading,speed);speed=boundary.speed;
  if(boundary.hit && performance.now()-lastBoundaryHit>900){lastBoundaryHit=performance.now();document.querySelector('#toast').textContent='ROAD EDGE — steer back onto the asphalt';}
  drivingAudio.update(Math.abs(speed)*3.6,throttle?1:0,Math.abs((left?1:0)-(right?1:0))*Math.min(1,Math.abs(speed)/28)*0.35);
  wheels.forEach(w=>{w.children[0].rotation.x+=speed*dt/.42;w.children[1].rotation.x+=speed*dt/.42;});
  const forward=new THREE.Vector3(Math.sin(heading),0,Math.cos(heading));
  if(cameraMode==='chase'){
    const desired=car.position.clone().addScaledVector(forward,-9.5).add(new THREE.Vector3(0,4.8,0));
    camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(car.position.clone().add(new THREE.Vector3(0,1.05,0)));
  }else{
    const desired=car.position.clone().addScaledVector(forward,1.15).add(new THREE.Vector3(0,1.48,0));
    camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(car.position.clone().addScaledVector(forward,22).add(new THREE.Vector3(0,1.0,0)));
  }
  speedReadout.textContent=String(Math.round(Math.abs(speed)*3.6)).padStart(3,'0');
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

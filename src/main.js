import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc8dc);
scene.fog = new THREE.Fog(0x9bc8dc, 100, 620);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 1200);
camera.position.set(0, 5, 11);
scene.add(new THREE.HemisphereLight(0xdceeff, 0x62734f, 2.0));
const sun = new THREE.DirectionalLight(0xffedcf, 3.0);
sun.position.set(-80, 130, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -100; sun.shadow.camera.right = 100;
sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100;
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x66845a, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; ground.receiveShadow = true; scene.add(ground);
const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 1100), new THREE.MeshStandardMaterial({ color: 0x343b40, roughness: 0.92 }));
road.rotation.x = -Math.PI / 2; road.position.y = 0.015; road.receiveShadow = true; scene.add(road);
const shoulderMat = new THREE.MeshStandardMaterial({ color: 0xc5bca4, roughness: 1 });
for (const x of [-9.5, 9.5]) {
  const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1100), shoulderMat);
  shoulder.rotation.x = -Math.PI / 2; shoulder.position.set(x, 0.02, 0); scene.add(shoulder);
}
const lineMat = new THREE.MeshStandardMaterial({ color: 0xf1e6bd, emissive: 0x16130c });
for (let z = -530; z < 550; z += 18) {
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 8), lineMat);
  dash.rotation.x = -Math.PI / 2; dash.position.set(0, 0.04, z); scene.add(dash);
}
const hillMat = new THREE.MeshStandardMaterial({ color: 0x718d62, roughness: 1 });
for (let i = 0; i < 34; i++) {
  const side = i % 2 ? 1 : -1, hill = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), hillMat);
  const scale = 18 + (i * 7 % 28);
  hill.scale.set(scale * 1.7, scale * 0.65, scale * 1.4);
  hill.position.set(side * (38 + (i * 17 % 95)), -scale * 0.15, -480 + i * 29); scene.add(hill);
}
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x58402b });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x315c3e, roughness: 1 });
for (let i = 0; i < 110; i++) {
  const side = i % 2 ? 1 : -1, z = -520 + i * 9.5, x = side * (15 + ((i * 37) % 45));
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.5, 6), trunkMat);
  trunk.position.set(x, 1.25, z); trunk.castShadow = true; scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(1.5 + (i % 3) * 0.3, 4.5, 7), leafMat);
  crown.position.set(x, 4.2, z); crown.castShadow = true; scene.add(crown);
}

const car = new THREE.Group();
const paint = new THREE.MeshStandardMaterial({ color: 0xd64c32, metalness: 0.55, roughness: 0.28 });
const glass = new THREE.MeshStandardMaterial({ color: 0x152a35, metalness: 0.25, roughness: 0.16 });
const dark = new THREE.MeshStandardMaterial({ color: 0x171b1d, roughness: 0.8 });
const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.62, 4.2), paint);
body.position.y = 0.78; body.castShadow = true; car.add(body);
const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.72, 1.95), glass);
cabin.position.set(0, 1.35, -0.18); cabin.castShadow = true; car.add(cabin);
const hood = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.15), paint);
hood.position.set(0, 1.05, 1.25); car.add(hood);
const wheels = [];
for (const x of [-1.02, 1.02]) for (const z of [-1.35, 1.35]) {
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 18), dark);
  wheel.rotation.z = Math.PI / 2; wheel.position.set(x, 0.43, z); wheel.castShadow = true; car.add(wheel); wheels.push(wheel);
}
for (const x of [-0.68, 0.68]) {
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.06), new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffd58a, emissiveIntensity: 1.1 }));
  lamp.position.set(x, 0.88, 2.12); car.add(lamp);
}
scene.add(car);

const keys = new Set();
let speed = 0, heading = 0, cameraMode = 'chase';
let fpsLimit = 60, lastFrame = 0, frameInterval = 1000 / 60;
const speedReadout = document.querySelector('#speed');
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === 'escape') toggleSettings();
  if (k === 'c') setCamera(cameraMode === 'chase' ? 'hood' : 'chase');
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
document.querySelectorAll('[data-key]').forEach(button => {
  const k = button.dataset.key;
  const down = e => { e.preventDefault(); keys.add(k); };
  const up = e => { e.preventDefault(); keys.delete(k); };
  button.addEventListener('pointerdown', down);
  button.addEventListener('pointerup', up);
  button.addEventListener('pointerleave', up);
  button.addEventListener('pointercancel', up);
});
function toggleSettings(force) {
  const panel = document.querySelector('#settings');
  panel.classList.toggle('open', force ?? !panel.classList.contains('open'));
}
document.querySelector('#openSettings').addEventListener('click', () => toggleSettings(true));
document.querySelector('#closeSettings').addEventListener('click', () => toggleSettings(false));
document.querySelector('#fps').addEventListener('change', e => {
  fpsLimit = Number(e.target.value); frameInterval = fpsLimit ? 1000 / fpsLimit : 0;
});
document.querySelector('#quality').addEventListener('change', e => {
  const quality = e.target.value;
  renderer.setPixelRatio(quality === 'low' ? 1 : quality === 'medium' ? 1.4 : Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = quality !== 'low';
  sun.shadow.mapSize.setScalar(quality === 'high' ? 2048 : 1024);
  renderer.setSize(innerWidth, innerHeight);
});
document.querySelector('#camera').addEventListener('change', e => setCamera(e.target.value));
function setCamera(mode) { cameraMode = mode; document.querySelector('#camera').value = mode; }

const clock = new THREE.Clock();
function animate(now) {
  requestAnimationFrame(animate);
  if (frameInterval && now - lastFrame < frameInterval) return;
  lastFrame = now;
  const dt = Math.min(clock.getDelta(), 0.04);
  const throttle = keys.has('w') || keys.has('arrowup');
  const reverse = keys.has('s') || keys.has('arrowdown');
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  const braking = keys.has(' ');
  if (throttle) speed += 19 * dt;
  else if (reverse) speed -= 23 * dt;
  else speed *= Math.pow(0.985, dt * 60);
  if (braking) speed *= Math.pow(0.90, dt * 60);
  speed = THREE.MathUtils.clamp(speed, -18, 58);
  const steerStrength = THREE.MathUtils.clamp(Math.abs(speed) / 16, 0.12, 1);
  if (left) heading += 1.55 * steerStrength * dt * Math.sign(speed || 1);
  if (right) heading -= 1.55 * steerStrength * dt * Math.sign(speed || 1);
  car.rotation.y = heading;
  car.position.x += Math.sin(heading) * speed * dt;
  car.position.z += Math.cos(heading) * speed * dt;
  car.position.x = THREE.MathUtils.clamp(car.position.x, -120, 120);
  wheels.forEach(w => w.rotation.x += speed * dt / 0.42);
  const forward = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
  if (cameraMode === 'chase') {
    const desired = car.position.clone().addScaledVector(forward, -8.5).add(new THREE.Vector3(0, 4.2, 0));
    camera.position.lerp(desired, 1 - Math.pow(0.001, dt));
    camera.lookAt(car.position.clone().add(new THREE.Vector3(0, 1.1, 0)));
  } else {
    const desired = car.position.clone().addScaledVector(forward, 1.1).add(new THREE.Vector3(0, 1.45, 0));
    camera.position.lerp(desired, 1 - Math.pow(0.001, dt));
    camera.lookAt(car.position.clone().addScaledVector(forward, 18).add(new THREE.Vector3(0, 1.1, 0)));
  }
  speedReadout.textContent = String(Math.round(Math.abs(speed) * 3.6)).padStart(3, '0');
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
});

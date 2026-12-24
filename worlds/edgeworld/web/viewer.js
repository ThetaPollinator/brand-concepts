// Theta EdgeWorld — first-person navigator (three.js r170, no build step)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

// ---------------------------------------------------------------- renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0a0618, 0.0019);
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 4000);
camera.rotation.order = 'YXZ';

// ---------------------------------------------------------------- procedural basalt/hex texture for the terrain
let _basalt = null;
function basaltTexture() {
  if (_basalt) return _basalt;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#12142a';
  g.fillRect(0, 0, S, S);
  // blotchy rock
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * S, y = Math.random() * S, r = 2 + Math.random() * 26;
    const v = Math.random();
    g.fillStyle = v > 0.5 ? `rgba(26,22,54,${0.05 + Math.random() * 0.1})` : `rgba(2,3,8,${0.08 + Math.random() * 0.12})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // faint hex lattice
  g.strokeStyle = 'rgba(139,92,246,0.16)';
  g.lineWidth = 1;
  const R = 26, h = Math.sin(Math.PI / 3) * R;
  for (let row = -1; row < S / h + 2; row++) {
    for (let col = -1; col < S / (R * 1.5) + 2; col++) {
      const cx = col * R * 1.5, cy = row * h * 2 + (col % 2 ? h : 0);
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 3 * k;
        const px = cx + R * Math.cos(a), py = cy + R * Math.sin(a);
        k ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.closePath(); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(26, 26);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _basalt = tex;
  return tex;
}

// ---------------------------------------------------------------- sky dome (gradient + stars)
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
  fragmentShader: `
    varying vec3 vDir; uniform float uTime;
    float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    void main(){
      vec3 d = normalize(vDir);
      float h = d.y;
      vec3 ember = vec3(1.0, 0.42, 0.07);
      vec3 mag   = vec3(0.88, 0.25, 0.98);
      vec3 vio   = vec3(0.30, 0.17, 0.62);
      vec3 ink   = vec3(0.012, 0.006, 0.040);
      vec3 col = ink;
      col = mix(col, vio, smoothstep(0.38, 0.14, h));
      col = mix(col, mag * 0.55, smoothstep(0.13, 0.035, h));
      col = mix(col, ember * 0.85, smoothstep(0.055, -0.005, h));
      // aurora ribbons high up
      float band = sin(d.x * 5.0 + d.z * 3.0 + uTime * 0.03) * 0.5 + 0.5;
      col += vec3(0.10, 0.35, 0.55) * pow(band, 6.0) * smoothstep(0.15, 0.55, h) * 0.35;
      // stars
      vec3 p = d * 300.0;
      vec3 ip = floor(p);
      float n = hash(ip);
      float star = smoothstep(0.9965, 1.0, n) * smoothstep(0.10, 0.30, h);
      float tw = 0.65 + 0.35 * sin(uTime * 2.0 + n * 100.0);
      col += vec3(0.85, 0.88, 1.0) * star * tw;
      // honeycomb moon
      vec3 md = normalize(vec3(0.42, 0.34, -0.84));
      float ang = acos(clamp(dot(d, md), -1.0, 1.0));
      float disc = smoothstep(0.085, 0.070, ang);
      float ring = smoothstep(0.11, 0.085, ang) * smoothstep(0.070, 0.085, ang);
      col += vec3(0.55, 0.48, 1.0) * disc * 0.75 + vec3(0.88, 0.25, 0.98) * ring * 0.25;
      gl_FragColor = vec4(col, 1.0);
    }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1600, 48, 32), skyMat);
sky.renderOrder = -10;
scene.add(sky);

// ---------------------------------------------------------------- lights
scene.add(new THREE.HemisphereLight(0x8b5cf6, 0x0a0618, 0.85));
const sun = new THREE.DirectionalLight(0xff9a55, 1.9);
sun.position.set(140, 70, 120);
scene.add(sun);
const fill = new THREE.DirectionalLight(0x78f0ff, 0.5);
fill.position.set(-160, 90, -110);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xe040fb, 0.55);
rim.position.set(-60, 40, 180);
scene.add(rim);

// ---------------------------------------------------------------- post
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.5, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------------------------------------------------------- state
let world = null;
let ground = [];            // meshes to raycast against for walking
const objects = [];         // {name, folder, slug, pos, district, theta}
const districtList = [];    // {folder, name, zone, zone_name, accent, blurb, theta, x, y, pad_r}
const player = { pos: new THREE.Vector3(0, 4.2, 30), yaw: 0, pitch: -0.02, velY: 0, fly: false, onGround: true };
const keys = new Set();
let locked = false;

const ray = new THREE.Raycaster();
ray.far = 1200;
const down = new THREE.Vector3(0, -1, 0);

function groundY(x, z) {
  ray.set(new THREE.Vector3(x, 260, z), down);
  const hits = ray.intersectObjects(ground, false);
  return hits.length ? hits[0].point.y : -13;
}

// ---------------------------------------------------------------- load
const loader = new GLTFLoader();
const cache = new Map();
function loadGLB(path) {
  if (!cache.has(path)) cache.set(path, loader.loadAsync(path).then((g) => g.scene));
  return cache.get(path);
}

async function boot() {
  const bar = $('bar').firstElementChild;
  const pct = $('pct');
  let done = 0, total = 1;
  const tick = (label) => {
    done++;
    bar.style.width = Math.round(100 * done / total) + '%';
    pct.textContent = label || `${done} / ${total}`;
  };
  try {
    world = await (await fetch('./world.json')).json();
    total = 2 + world.objects.length;
    tick('world map');

    const env = await loadGLB('./env.glb');
    scene.add(env);
    env.traverse((o) => {
      if (o.isMesh && /^EW_(Terrain|Pad|Rim|Hub|Sign|Path|RingRoad)/.test(o.name)) ground.push(o);
      // Blender emission strengths (up to 12) are tuned for EEVEE; tone them down for a bloom'd web frame
      if (o.isMesh && o.material) {
        const flat = /^EW_(Path|RingRoad)/.test(o.name);
        for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
          if (!m) continue;
          if (m.emissiveIntensity > 1.2) m.emissiveIntensity = 1.2 + (m.emissiveIntensity - 1.2) * 0.22;
          if (flat) m.emissiveIntensity *= 0.5;
          if (/^EW_Hub/.test(o.name)) m.emissiveIntensity *= 0.62;
          if (/^EW_Terrain/.test(o.name)) {
            m.map = basaltTexture();
            m.color.set(0xffffff);
            m.roughness = 0.92;
            m.metalness = 0.0;
            m.needsUpdate = true;
          }
        }
      }
    });
    tick('terrain and districts');

    // districts
    for (const [folder, d] of Object.entries(world.districts)) {
      districtList.push({ folder, ...d, tx: d.x, tz: -d.y });
    }
    districtList.sort((a, b) => a.folder.localeCompare(b.folder));

    // objects, 8 at a time
    let idx = 0;
    const pending = world.objects.slice();
    async function worker() {
      while (pending.length) {
        const p = pending.shift();
        try {
          const src = await loadGLB('./' + p.asset);
          const obj = src.clone(true);
          obj.position.set(p.x, p.z, -p.y);
          obj.rotation.y = p.yaw;
          obj.scale.setScalar(p.scale);
          scene.add(obj);
          // the glb origin sits on the base centre, so the object position is its ground point
          const d = world.districts[p.folder];
          objects.push({ name: p.slug, folder: p.folder, pos: new THREE.Vector3(p.x, p.z, -p.y), district: d.name, theta: d.theta });
        } catch (e) {
          console.warn('asset failed', p.asset, e);
        }
        tick();
      }
    }
    await Promise.all(Array.from({ length: 8 }, worker));

    buildMenu();
    $('pct').textContent = `${objects.length} objects in ${districtList.length} districts`;
    $('enter').style.opacity = 1;
    $('enter').disabled = false;
  } catch (e) {
    console.error(e);
    $('pct').textContent = 'load error: ' + e.message;
    $('pct').style.color = '#ff7a18';
  }
}

function buildMenu() {
  const g = $('mgrid');
  g.innerHTML = '';
  for (const d of districtList) {
    const a = document.createElement('a');
    // world.json is this project's own local data file (not user input); markup is built from its district fields
    a.innerHTML = `<em style="color:${d.accent}">${d.folder} · ${d.zone_name} · ${d.zone}</em><b>${d.name}</b><span>${d.blurb}</span>`;
    a.onclick = () => { closeMenu(); teleport(d); };
    g.appendChild(a);
  }
}

function teleport(d) {
  const cx = d.tx, cz = d.tz;
  const r = Math.hypot(cx, cz) || 1;
  const ux = cx / r, uz = cz / r;
  const off = (d.pad_r || 16) + 9;
  player.pos.set(cx - ux * off, 0, cz - uz * off);
  player.pos.y = groundY(player.pos.x, player.pos.z) + 1.72;
  const dx = cx - player.pos.x, dz = cz - player.pos.z;
  const L = Math.hypot(dx, dz) || 1;
  player.yaw = Math.atan2(-dx / L, -dz / L);
  player.pitch = 0.02;
  player.fly = false;
  showDistrict(d, 5);
}

// ---------------------------------------------------------------- input
addEventListener('keydown', (e) => {
  if (e.code === 'Tab') e.preventDefault();
  keys.add(e.code);
  if (e.code === 'KeyF') { player.fly = !player.fly; player.velY = 0; }
  if (e.code === 'KeyM' || e.code === 'Tab') { document.pointerLockElement ? document.exitPointerLock() : null; toggleMenu(); }
  if (e.code === 'Escape') closeMenu();
});
addEventListener('keyup', (e) => keys.delete(e.code));

renderer.domElement.addEventListener('click', () => {
  if (!locked && !$('menu').classList.contains('on')) renderer.domElement.requestPointerLock();
});
$('enter').addEventListener('click', () => {
  $('loading').style.opacity = 0;
  setTimeout(() => $('loading').style.display = 'none', 650);
  renderer.domElement.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === renderer.domElement; });
document.addEventListener('mousemove', (e) => {
  if (!locked) return;
  const s = 0.0022;
  player.yaw -= e.movementX * s;
  player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - e.movementY * s));
});

function toggleMenu() { $('menu').classList.toggle('on'); }
function closeMenu() { $('menu').classList.remove('on'); }

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

// ---------------------------------------------------------------- HUD
let districtTimer = 0;
function showDistrict(d, seconds = 3.5) {
  $('dzone').textContent = `${d.folder} · ${d.zone_name} zone · ${d.zone}`;
  $('dzone').style.color = d.accent;
  $('dname').textContent = d.name;
  $('dname').style.color = d.accent;
  $('dblurb').textContent = d.blurb;
  const el = $('district');
  el.style.borderLeftColor = d.accent;
  el.style.opacity = 1;
  districtTimer = seconds;
  el.dataset.folder = d.folder;
}
let shownObject = null;
function showObject(o) {
  if (shownObject === o) return;
  shownObject = o;
  const el = $('object');
  if (!o) { el.style.opacity = 0; return; }
  $('oname').textContent = o.name.replace(/-/g, ' ').toUpperCase();
  $('otheta').textContent = `${o.folder} · ${o.district} — ${o.theta}`;
  el.style.opacity = 1;
}

// minimap
const mapc = $('mapc');
const mctx = mapc.getContext('2d');
function drawMap() {
  const W = mapc.width, R = W / 2, scale = (R - 14) / 215;
  mctx.clearRect(0, 0, W, W);
  mctx.save();
  mctx.translate(R, R);
  // rings
  mctx.strokeStyle = 'rgba(139,92,246,.28)';
  mctx.lineWidth = 1.5;
  for (const rr of [88, 176]) { mctx.beginPath(); mctx.arc(0, 0, rr * scale, 0, 7); mctx.stroke(); }
  // districts
  for (const d of districtList) {
    const x = d.tx * scale, y = d.tz * scale;
    mctx.beginPath();
    mctx.arc(x, y, (d.pad_r || 12) * scale * 0.9, 0, 7);
    mctx.fillStyle = d.accent + '44';
    mctx.fill();
    mctx.strokeStyle = d.accent;
    mctx.lineWidth = 2;
    mctx.stroke();
  }
  // hub
  mctx.beginPath(); mctx.arc(0, 0, 5, 0, 7); mctx.fillStyle = '#f5c451'; mctx.fill();
  // player
  const px = player.pos.x * scale, pz = player.pos.z * scale;
  mctx.save();
  mctx.translate(px, pz);
  mctx.rotate(-player.yaw + Math.PI);
  mctx.beginPath();
  mctx.moveTo(0, -9); mctx.lineTo(6, 7); mctx.lineTo(0, 3); mctx.lineTo(-6, 7); mctx.closePath();
  mctx.fillStyle = '#ffffff';
  mctx.fill();
  mctx.restore();
  mctx.restore();
  // north
  mctx.fillStyle = '#78f0ff';
  mctx.font = '600 15px ui-monospace,monospace';
  mctx.textAlign = 'center';
  mctx.fillText('N', R, 20);
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock();
let mapTick = 0;

function step(dt) {
  const speedWalk = 8.5, speedRun = 18, speedFly = 46;
  const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const move = new THREE.Vector3();
  if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(fwd);
  if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(fwd);
  if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right);
  if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right);
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
  let speed = player.fly ? (run ? speedFly * 1.8 : speedFly) : (run ? speedRun : speedWalk);
  if (move.lengthSq() > 0) {
    move.normalize();
    const nx = player.pos.x + move.x * speed * dt;
    const nz = player.pos.z + move.z * speed * dt;
    if (player.fly) {
      player.pos.x = nx; player.pos.z = nz;
    } else {
      // block walking up anything steeper than 1.1 m
      const gy = groundY(nx, nz);
      if (gy - (player.pos.y - 1.72) < 1.2) { player.pos.x = nx; player.pos.z = nz; }
    }
  }
  if (player.fly) {
    if (keys.has('Space')) player.pos.y += speed * dt;
    if (keys.has('ControlLeft') || keys.has('KeyC')) player.pos.y -= speed * dt;
    player.pos.y = Math.max(groundY(player.pos.x, player.pos.z) + 1.2, player.pos.y);
  } else {
    player.velY -= 24 * dt;
    player.pos.y += player.velY * dt;
    const gy = groundY(player.pos.x, player.pos.z) + 1.72;
    if (player.pos.y <= gy) { player.pos.y = gy; player.velY = 0; player.onGround = true; }
    else player.onGround = false;
    if ((keys.has('Space')) && player.onGround) { player.velY = 8.2; player.onGround = false; }
  }
  camera.position.copy(player.pos);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  // HUD: district proximity
  let near = null, nd = 1e9;
  for (const d of districtList) {
    const dd = Math.hypot(player.pos.x - d.tx, player.pos.z - d.tz) - (d.pad_r || 12);
    if (dd < nd) { nd = dd; near = d; }
  }
  if (near && nd < 26) showDistrict(near, 0.6);
  districtTimer -= dt;
  if (districtTimer <= 0) $('district').style.opacity = 0;

  // HUD: object proximity
  let oNear = null, od = 14;
  for (const o of objects) {
    const d3 = Math.hypot(player.pos.x - o.pos.x, player.pos.z - o.pos.z);
    if (d3 < od) { od = d3; oNear = o; }
  }
  showObject(oNear);

  $('coords').textContent = `${player.pos.x.toFixed(1)} m E · ${(-player.pos.z).toFixed(1)} m N · ALT ${player.pos.y.toFixed(1)} m${player.fly ? ' · FLY' : ''}`;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  skyMat.uniforms.uTime.value += dt;
  sky.position.copy(camera.position);
  if (world) step(dt);
  composer.render();
  if (++mapTick % 4 === 0) drawMap();
}

// debug / deep-link: ?x=&z=&yaw=&fly=1
if (params.has('x')) {
  player.pos.set(parseFloat(params.get('x')), 8, parseFloat(params.get('z') || '0'));
  player.yaw = parseFloat(params.get('yaw') || '0');
  if (params.get('fly') === '1') player.fly = true;
}

boot();
animate();
window.__edgeworld = { scene, camera, player, objects, districtList, teleport };

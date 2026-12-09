// Side-on painterly snowboarding scene. Hand-painted PNG cards on parallax layers.
// The concept art has warm peach highlights, cool blue-violet shadows and distant
// peaks that fade into the sky. In the game everything looks flat and washed out,
// the far mountains hardly move when the rider is going fast, and there are thin
// pale outlines around the trees and the penguin.
import * as THREE from 'three';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(devicePixelRatio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.4;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#c9d6e8');

const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 4, 30);

scene.add(new THREE.AmbientLight(0xffffff, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 0.6);
sun.position.set(-10, 20, 10);
scene.add(sun);

const loader = new THREE.TextureLoader();
// Layer cards, back to front. z is the depth plane; scale keeps apparent size.
const LAYERS = [
  { file: 'peaks.png', z: -120, scale: 5.0, speed: 0.05 },
  { file: 'ridge.png', z: -60, scale: 3.0, speed: 0.2 },
  { file: 'forest.png', z: -25, scale: 1.8, speed: 0.5 },
  { file: 'slope.png', z: 0, scale: 1.0, speed: 1.0 },
];
const cards = LAYERS.map((l) => {
  const tex = loader.load(`/art/${l.file}`);
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 1 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(64 * l.scale, 24 * l.scale), mat);
  mesh.position.z = l.z;
  scene.add(mesh);
  return { ...l, mesh };
});

const riderTex = loader.load('/art/penguin.png');
const rider = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.MeshStandardMaterial({ map: riderTex, transparent: true }),
);
rider.position.set(0, 1, 1);
scene.add(rider);

let x = 0;
renderer.setAnimationLoop((t) => {
  x += 0.08;
  for (const c of cards) c.mesh.position.x = -x * c.speed;
  rider.position.y = 1 + Math.sin(t / 300) * 0.05;
  renderer.render(scene, camera);
});

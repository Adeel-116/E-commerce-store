import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { GLTFExporter } from './vendor/GLTFExporter.js';
import { createGarment } from './garment.js';

const stage = document.getElementById('stage');
const status = document.getElementById('status');
try {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute('aria-label', 'Rotate the 3D maxi dress using touch or mouse');
  stage.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .01, 20);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, .76, 0);
  controls.enableDamping = true; controls.enablePan = false;
  controls.minDistance = 1.3; controls.maxDistance = 5;
  controls.minPolarAngle = .25; controls.maxPolarAngle = Math.PI * .8;
  controls.autoRotateSpeed = 1.1;
  const setView = (angle) => {
    controls.autoRotate = false;
    controls.target.set(0, .76, 0);
    document.getElementById('spin').setAttribute('aria-pressed', 'false');
    camera.position.set(Math.sin(angle) * 2.9, 1.05, Math.cos(angle) * 2.9);
    controls.update();
  };
  setView(.18);
  scene.add(new THREE.HemisphereLight(0xfffcf2, 0x627365, 2.5));
  const key = new THREE.DirectionalLight(0xfff9eb, 3.2);
  key.position.set(2.5,4,4); key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.camera.left = -1.5; key.shadow.camera.right = 1.5;
  key.shadow.camera.top = 2; key.shadow.camera.bottom = -2;
  key.shadow.bias = -.0003; scene.add(key);
  const rim = new THREE.DirectionalLight(0xd4e4ff, 1.7); rim.position.set(-3,2,-2); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2,96), new THREE.ShadowMaterial({ opacity: .13 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const garment = await createGarment(); scene.add(garment);
  const resize = () => { const {width,height} = stage.getBoundingClientRect(); renderer.setSize(width,height); camera.aspect = width/height; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(stage); resize();
  document.getElementById('front').onclick = () => setView(0);
  document.getElementById('side').onclick = () => setView(Math.PI / 2);
  document.getElementById('back').onclick = () => setView(Math.PI);
  document.getElementById('neckline').onclick = () => {
    controls.autoRotate = false;
    document.getElementById('spin').setAttribute('aria-pressed', 'false');
    controls.target.set(0,1.35,0);
    camera.position.set(.36,2.04,1.12);
    controls.update();
  };
  document.getElementById('spin').onclick = (event) => { controls.autoRotate = !controls.autoRotate; event.currentTarget.setAttribute('aria-pressed', String(controls.autoRotate)); };
  document.getElementById('wire').onclick = (event) => { const wire = event.currentTarget.getAttribute('aria-pressed') !== 'true'; garment.traverse((object) => { if (object.isMesh) object.material.wireframe = wire; }); event.currentTarget.setAttribute('aria-pressed', String(wire)); };
  controls.addEventListener('change', () => renderer.render(scene,camera));
  renderer.setAnimationLoop(() => { controls.update(); });
  renderer.render(scene,camera);
  // Used by the artifact-generation/check script; exports the garment only.
  window.exportGarment = async () => {
    const result = await new GLTFExporter().parseAsync(garment, { binary: true });
    const bytes = new Uint8Array(result);
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 32768) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
    }
    return btoa(binary);
  };
  window.garmentPreview = { scene, garment, camera, renderer };
  status.textContent = '3D sample ready. Explore the front, side and inferred back.';
  document.body.dataset.ready = 'true';
} catch (error) {
  console.error(error);
  status.textContent = 'The 3D preview could not load. Use a browser with WebGL enabled or download the GLB model.';
  document.getElementById('fallback').style.display = 'block';
}

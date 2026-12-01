import * as THREE from 'three';

// Dimensions in metres are illustrative; no physical measurements were supplied.
// UVs reuse the prepared front garment; the back uses the same inferred print.
export async function createGarment() {
  const texture = await new THREE.TextureLoader().loadAsync('/try-on/blue-floral-maxi.png');
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const fabric = new THREE.MeshStandardMaterial({ map: texture, roughness: .94, metalness: 0, side: THREE.DoubleSide });
  fabric.name = 'Ivory cotton with blue floral reference print';
  const dress = new THREE.Group();
  dress.name = 'Blue floral maxi — approximate prototype';
  dress.userData = { reference: 'blue-floral-maxi.png', approximate: true, units: 'metres', back: 'Inferred from front; not measured', rigged: false };
  // Spread front/back UVs evenly around the circumference to avoid stretched
  // texels at the side seams produced by a flat planar projection.
  const around = (angle) => Math.asin(Math.sin(angle)) * 2 / Math.PI;

  function surface(name, rows, columns, sample, material = fabric) {
    const positions = [], uvs = [], indices = [];
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= columns; col++) {
        const { position, uv } = sample(row / rows, col / columns * Math.PI * 2);
        positions.push(...position); uvs.push(...uv);
      }
    }
    for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
      const a = row * (columns + 1) + col, b = a + columns + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = true;
    dress.add(mesh);
    return mesh;
  }

  const skirtFabric = fabric.clone();
  // Only the decorative scalloped hem uses the source alpha; the neckline
  // and shoulders are entirely geometry, with opaque materials.
  skirtFabric.alphaTest = .45;
  surface('Flared skirt with radial folds and scalloped hem', 56, 128, (t, angle) => {
    const flare = Math.pow(t, .95);
    const radius = .145 + .41 * flare;
    const pleat = Math.sin(angle * 14 + .3 * t) * (.003 + .022 * flare);
    const x = (radius + pleat) * Math.sin(angle);
    const z = (.095 + .255 * flare + pleat) * Math.cos(angle);
    const hemScallop = .012 * Math.cos(angle * 28) * Math.pow(t, 20);
    const y = 1.105 - 1.065 * t + hemScallop;
    const sourceHalfWidth = .108 + .365 * t;
    return { position: [x,y,z], uv: [.5 + around(angle) * sourceHalfWidth * .96, 1 - (.244 + .704 * t)] };
  }, skirtFabric);

  const smooth = (low, high, value) => THREE.MathUtils.smoothstep(value, low, high);
  const outerShoulder = (angle) => {
    const x = .198 * Math.sin(angle), z = .108 * Math.cos(angle);
    return new THREE.Vector3(x, 1.345 + .11 * smooth(.105, .151, Math.abs(x)), z);
  };
  // A real open, rounded-square boundary, connected to shoulder panels.
  // No transparency mask is used to pretend that the neckline is a hole.
  const neck = (angle) => {
    const s = Math.sin(angle), c = Math.cos(angle);
    const x = .112 * Math.sign(s) * Math.pow(Math.abs(s), .28);
    const z = .074 * Math.sign(c) * Math.pow(Math.abs(c), .28);
    return new THREE.Vector3(x, 1.345 + .11 * (1 - smooth(.042, .071, Math.abs(z))), z);
  };
  const fabricUV = (x, y, halfWidth = .15) => [
    .5 + THREE.MathUtils.clamp(x / .198, -1, 1) * halfWidth,
    1 - THREE.MathUtils.clamp(.244 - (y - 1.105) * .505, .064, .244),
  ];
  surface('Fitted bodice sewn to shoulders', 40, 128, (t, angle) => {
    const top = outerShoulder(angle);
    const radius = .145 + .053 * Math.sin(t * Math.PI * .5);
    const depth = .095 + .022 * Math.sin(t * Math.PI) + .013 * t;
    const x = radius * Math.sin(angle), z = depth * Math.cos(angle);
    const y = 1.105 + (top.y - 1.105) * t;
    return { position: [x,y,z], uv: fabricUV(x, y, .106 + .042 * t) };
  });
  const shoulderPoint = (t, angle) => neck(angle).lerp(outerShoulder(angle), t);
  surface('Shoulder panels around open square neckline', 12, 128, (t, angle) => {
    const p = shoulderPoint(t, angle);
    return { position: p.toArray(), uv: fabricUV(p.x, p.y) };
  });
  const trim = new THREE.MeshStandardMaterial({ color: 0x173e64, roughness: .92, side: THREE.DoubleSide });
  trim.name = 'Blue neckline binding';
  surface('Blue binding around neckline', 3, 128, (t, angle) => {
    const p = shoulderPoint(t * .23, angle); p.y += .0012;
    return { position: p.toArray(), uv: [angle / (2 * Math.PI), t] };
  }, trim);
  surface('Outer neckline binding seam', 3, 128, (t, angle) => {
    const p = outerShoulder(angle); p.x *= 1.002; p.z *= 1.002;
    p.y -= .012 * t;
    return { position: p.toArray(), uv: [angle / (2 * Math.PI), t] };
  }, trim);
  // Visible edge thickness and lining, without a face across the opening.
  const lining = new THREE.MeshStandardMaterial({ color: 0xdcd6c5, roughness: 1, side: THREE.DoubleSide });
  lining.name = 'Ivory inner seam facing';
  surface('Inner neckline facing', 4, 128, (t, angle) => {
    const p = neck(angle); p.x *= .994; p.z *= .994; p.y -= .022 * t;
    return { position: p.toArray(), uv: [angle / (2 * Math.PI), t] };
  }, lining);

  const seamMaterial = new THREE.MeshStandardMaterial({ color: 0xede7d7, roughness: 1 });
  const stitchPoints = Array.from({ length: 129 }, (_, i) => {
    const p = shoulderPoint(.17, i / 128 * Math.PI * 2); p.y += .0025; return p;
  });
  const stitch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stitchPoints, true), 192, .00065, 5, true), seamMaterial);
  stitch.name = 'Neckline edge stitching'; dress.add(stitch);

  for (const sign of [-1, 1]) {
    surface(sign < 0 ? 'Left rounded shoulder cap' : 'Right rounded shoulder cap', 14, 64, (t, angle) => {
      const phi = t * Math.PI / 2;
      const radius = .076 * Math.sin(phi);
      const cap = .076 * Math.cos(phi);
      const x = sign * (.188 - .31 * cap) + radius * Math.sin(angle) * .95;
      const y = 1.389 + .95 * cap + sign * radius * Math.sin(angle) * .31;
      const z = radius * Math.cos(angle);
      return { position: [x,y,z], uv: [.5 + sign * .17 + around(angle) * .015 * Math.sin(phi), 1 - (.13 - .02 * Math.sin(phi))] };
    });
    surface(sign < 0 ? 'Left full-length sleeve' : 'Right full-length sleeve', 36, 64, (t, angle) => {
      const radius = .076 - .025 * Math.sin(Math.PI * t) + .006 * t;
      const centerX = sign * (.188 + .17 * t);
      const centerY = 1.389 - .52 * t;
      const circularX = radius * Math.sin(angle);
      const x = centerX + circularX * .95;
      const y = centerY + sign * circularX * .31;
      const z = radius * Math.cos(angle);
      const sourceX = .5 + sign * (.156 + .13 * t) + around(angle) * .04;
      return { position: [x,y,z], uv: [sourceX, 1 - (.092 + .296 * t - sign * Math.sin(angle) * .014)] };
    });
  }
  return dress;
}

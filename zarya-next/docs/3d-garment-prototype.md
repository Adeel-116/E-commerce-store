# Blue floral maxi 3D sample

Start the existing app and open `/try-on/3d/index.html`.
The viewer has touch/mouse orbit, zoom, front/side/back views, auto rotation,
wireframe and a downloadable `blue-floral-maxi.glb`. No camera is required.
The self-contained GLB can also be opened in Blender or a glTF viewer.

The sample is a procedural garment with eleven meshes: fitted bodice, pleated
flared skirt with scalloped hem, shoulder panels around a physically open square
neckline, blue binding, an inner facing, seam stitching, two rounded shoulder caps
and two hollow sleeves. The neckline detail view shows the opening and shoulders.
It uses the existing transparent
garment image for texture UVs. Geometry, back print, dimensions and shoulder
construction are inferred; they are not reconstructed garment patterns or actual
product measurements. The dupatta is excluded. It has no skeleton, skin weights,
cloth solver or camera fitting. The current 2D camera try-on is unchanged.

`public/try-on/3d/garment.js` is the geometry source. Three.js 0.180.0 module,
OrbitControls and GLTFExporter are vendored under `vendor/` with the MIT license
so the preview does not need a third-party CDN at runtime.

To regenerate the GLB and preview screenshots, serve `public/` on
`127.0.0.1:8765` and run `node output/try-on/check-3d.cjs` in the local workspace
(uses the already installed Playwright). The check validates desktop/mobile
layout, controls, texture embedding, GLB header/mesh count and download. A ray
through the neck opening misses the garment while a ray at the shoulder hits it,
confirming that the neck opening is actual geometry rather than a transparency mask.

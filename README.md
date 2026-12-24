# ThetaPollinator Research — brand concept system

The visual concept system behind ThetaPollinator Research: banner concepts, motion clips, 3D models
and navigable worlds, published as cloneable assets.

Everything here is machine-rendered concept art for the Theta EdgeCloud visual language — near-black
fields, violet and magenta bloom, ember horizons, honeycomb hardware and the swarm.

**Not affiliated with Theta Labs.** Theta, Theta Network, Theta EdgeCloud and the Theta marks are
trademarks of Theta Labs, used unmodified in the artwork and not licensed by this repository's license.
See [Not affiliated](#not-affiliated).

## What is in the repo

| set | files | size |
|---|---|---|
<!-- COUNTS:START -->
| images (WebP) | 531 | 84.1 MB |
| clips (MP4, 10 s) | 41 | 123.4 MB |
| 3D models (GLB, Draco) | 107 | 504.8 MB |
| worlds (EdgeWorld HTML + GLB) | 130 | 172.7 MB |
| social: X header + avatars (PNG) | 7 | 6.2 MB |
| **total** | **816** | **891.3 MB** |
<!-- COUNTS:END -->

### Layout

One collated folder per media type. Every filename carries its concept batch number as a prefix, so
the whole set lives in a single folder while the version stays on the file
(`55_swarm-river-aisle.webp` is batch 55's swarm-river-aisle).

```
images/<batch>_<slug>.webp       banner and concept images (1600×800 banners, 1024×1024 square concepts), WebP q92
clips/<batch>_<slug>_10s.mp4     10-second motion clips, 960×480, H.264
3d/<batch>_<slug>.glb            concept 3D models, glTF 2.0 (Draco mesh + WebP textures)
worlds/edgeworld/                EdgeWorld: a navigable three.js world built from the concept library
worlds/edgeworld/web/            the browser experience: index.html, viewer.js, world.json, env.glb, vendored three.js
worlds/edgeworld/assets/glb/     the monuments placed in the world (~14k triangles, 1024 px textures)
worlds/edgeworld/world/renders/  renders shown on the world's landing page
social/x-header/                 X profile header (3000×1200 and 1500×600, PNG) + avatar candidates
catalog.json                     every asset with byte size, SHA-256, batch number and dimensions
tools/scan.py                    generic secret scan (run locally or in CI)
```

### Updates

The repository is refreshed quarterly — 1 January, 1 April, 1 July and 1 October — from the brand
working tree. Each refresh brings in the work finished since the last one and regenerates
`catalog.json` and the counts above in step with the files.

### Walk a world

`worlds/edgeworld/` is a complete, self-contained web world (three.js r170 vendored, no build step).
Clone the repository, serve the world folder, open it in a browser:

```bash
cd worlds/edgeworld
python -m http.server 8791
# open http://localhost:8791/       landing page: renders + district list
# open http://localhost:8791/web/   the walker
```

The walker is first person: WASD walk, Shift run, Space jump, F fly, M opens the district menu
(click a district to teleport), pointer-lock mouse look, live minimap. The world loads its models
over HTTP, so open it through the server rather than from disk.

## How the assets were made

| stage | production | delivered here as |
|---|---|---|
| concept image | krea-3 render at 2K, cropped to 2:1; type, marks, rules and glow composited in Pillow (Impact 126 title, Bahnschrift Secondary lines, Consolas disclaimer); Theta mark luminance-extracted from the official sign and screened | WebP 1600×800, quality 92 |
| motion clip | Wan 2.2 TI2V-5B image-to-video from the unlettered base render (image-to-video on lettered art re-renders type as glyph melt); two-pass 24 fps or 12 fps slow-motion retime, 10 s | MP4 H.264 yuv420p, metadata stripped, faststart |
| concept 3D | Trellis2 from the unlettered base: 1024 voxel, 2048 texture | GLB optimised with glTF-Transform (Draco mesh compression, WebP textures) |
| world | concept GLBs decimated to ~14k triangles with 1024 px textures, placed on 21 district hex pads in a Blender scene; EEVEE 1920×1080 renders; three.js r170 first-person walker, vendored, no build step | `worlds/edgeworld/` — the HTML world, its renders and the GLBs it loads |

Values in `catalog.json` are measured from the files in this repository: byte size, SHA-256, pixel
dimensions and clip duration. Nothing here is a metric, a forecast or an estimate.

## Using the assets

Fork, branch, pull request. Issues are open. The organisation's brand rules — palette tokens, type
spec, layout and the asset log — live in the organisation profile repository under `brand/BRAND.md`.

## License

- Artwork, images, video and 3D models: [Creative Commons Attribution 4.0 International](LICENSE).
- `catalog.json`, `tools/scan.py` and repository text: MIT.
- Trademarks and the Theta marks carve-out: [NOTICE.md](NOTICE.md).

## Not affiliated

ThetaPollinator Research is independent. Theta, Theta Network, Theta EdgeCloud and Theta Labs are
trademarks of their respective owners. Nothing in this repository is reviewed, endorsed or approved by
Theta Labs, and the Theta marks appearing in the artwork are not licensed under this repository's
license.

# ThetaPollinator Research — brand concept system

The visual concept system behind ThetaPollinator Research: banner concepts, motion clips, 3D models
and game-ready world models, published as cloneable assets.

Everything here is machine-rendered concept art for the Theta EdgeCloud visual language — near-black
fields, violet and magenta bloom, ember horizons, honeycomb hardware and the swarm. Concept batches are
numbered; batch 55 carries the locked org wordmark lockup (`THETAPOLLINATOR` / `RESEARCH` /
`INDEPENDENT RESEARCH ON THE THETA NETWORK`).

**Not affiliated with Theta Labs.** Theta, Theta Network, Theta EdgeCloud and the Theta marks are
trademarks of Theta Labs, used unmodified in the artwork and not licensed by this repository's license.
See [Not affiliated](#not-affiliated).

## What is in the repo

| set | files | size |
|---|---|---|
<!-- COUNTS:START -->
| concept images (WebP) | 411 | 61.9 MB |
| motion clips (MP4, 10 s) | 41 | 123.4 MB |
| concept 3D models (GLB, Draco) | 69 | 320.2 MB |
| world models (GLB) | 63 | 87.0 MB |
| X header + avatars (PNG) | 7 | 6.2 MB |
| **total** | **591** | **598.7 MB** |
<!-- COUNTS:END -->

### Layout

```
concepts/<batch>/<slug>.webp           single banner and concept images (1600×800 banners, 1024×1024 square concepts), WebP q92
concepts/<batch>/video/<slug>_10s.mp4  10-second motion clips, 960×480, H.264
concepts/<batch>/3d/<slug>.glb         concept 3D models, glTF 2.0 (Draco mesh + WebP textures)
world/<batch>__<slug>.glb              game-ready world models, ~14k triangles, 1024 px textures
social/x-header/                       X profile header (3000×1200 and 1500×600, PNG) + avatar candidates
catalog.json                           every asset with byte size, SHA-256 and dimensions
tools/scan.py                          generic secret scan (run locally or in CI)
```

### Batches

<!-- BATCHES:START -->
| batch | images | clips | 3D |
|---|---|---|---|
| [50](concepts/50/) | 50 | 1 | 1 |
| [51](concepts/51/) | 17 | 1 | 3 |
| [52](concepts/52/) | 19 | 1 | 3 |
| [53](concepts/53/) | 22 | 1 | 3 |
| [54](concepts/54/) | 13 | 1 | 3 |
| [55](concepts/55/) | 50 | 1 | 3 |
| [56](concepts/56/) | 8 | 1 | 3 |
| [57](concepts/57/) | 8 | 1 | 3 |
| [58](concepts/58/) | 8 | 1 | 3 |
| [59](concepts/59/) | 8 | 1 | 3 |
| [60](concepts/60/) | 8 | 1 | 3 |
| [61](concepts/61/) | 20 | 3 | 5 |
| [62](concepts/62/) | 20 | 3 | 5 |
| [63](concepts/63/) | 20 | 3 | 6 |
| [64](concepts/64/) | 20 | 3 | 4 |
| [65](concepts/65/) | 20 | 3 | 3 |
| [66](concepts/66/) | 20 | 3 | 3 |
| [67](concepts/67/) | 20 | 3 | 3 |
| [68](concepts/68/) | 20 | 3 | 3 |
| [69](concepts/69/) | 20 | 3 | 3 |
| [70](concepts/70/) | 20 | 3 | 3 |
<!-- BATCHES:END -->

## How the assets were made

| stage | production | delivered here as |
|---|---|---|
| concept image | krea-3 render at 2K, cropped to 2:1; type, marks, rules and glow composited in Pillow (Impact 126 title, Bahnschrift Secondary lines, Consolas disclaimer); Theta mark luminance-extracted from the official sign and screened | WebP 1600×800, quality 92 |
| motion clip | Wan 2.2 TI2V-5B image-to-video from the unlettered base render (image-to-video on lettered art re-renders type as glyph melt); two-pass 24 fps or 12 fps slow-motion retime, 10 s | MP4 H.264 yuv420p, metadata stripped, faststart |
| concept 3D | Trellis2 from the unlettered base: 1024 voxel, 2048 texture | GLB optimised with glTF-Transform (Draco mesh compression, WebP textures) |
| world model | concept GLB joined, decimated to ~14k triangles, textures resized to 1024 px for real-time use | GLB, unmodified |

Values in `catalog.json` are measured from the files in this repository: byte size, SHA-256, pixel
dimensions and clip duration. Nothing here is a metric, a forecast or an estimate.

## What is deliberately not here

The production working tree stays private. Not published:

- unlettered base renders, raw krea/Wan/Trellis outputs and prompt logs
- build scripts, per-batch manifests, contact sheets, QA strips, turntables and still frames
- lossless PNG masters (the published images are the same frames as WebP q92)
- original 30–55 MB concept GLB masters (the published GLBs are the compressed delivery copies)
- profile wallpapers and any personal or host-specific material

Every file that enters this repository passes a publish gate first: API-key and token patterns,
private-key blocks, wallet keys and addresses, emails outside the organisation, private and overlay IP
ranges, host paths and machine identifiers are all blocked, and the working tree is reverted if
anything hits. `tools/scan.py` is the generic half of that gate and can be run locally or wired into
CI (`python3 tools/scan.py --root .`).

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

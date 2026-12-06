# Rendering: light, shadow, materials, reflections, sky, camera, geometry, nature

Most of this file applies to 3D and 2.5D games. For 2D, stylised or terminal games, read the **Stylised** column. That is how to get the idea without the AAA machinery. Coherence with the art direction matters more than the number of techniques. Don't add physically based features to a painterly game unless they serve the look.

**How to use this file.** It is a glossary, so that you recognise a term and know its cheap equivalent. For "looks flat or cheap", start with the checklist in §9 and follow it to the one or two tables it points at. Rows marked N/A or "engine-level" are not audit items for a web or small game, so leave them out of reports. For three.js API details and traps, see `platforms.md` §3.

## Contents
1. Light
2. Shadows and darkness
3. Materials and surfaces
4. Reflections
5. Sky, air and water
6. Camera and post-processing
7. Geometry and detail
8. Nature
9. Audit checklist for "looks flat or cheap"

---

## 1. Light

| Term | What | Care when | Stylised / cheap version |
|---|---|---|---|
| PBR (physically based rendering) | Materials described by physical parameters (albedo, roughness, metalness) that look consistent under any light | Realistic 3D | Unlit or toon materials with hand-picked palettes |
| Linear colour space | Do lighting math in linear space, then convert to sRGB for display. Getting it wrong causes muddy gradients and blown-out lights | Any lit 3D, any colour blending | three.js: `renderer.outputColorSpace = SRGBColorSpace`, and mark colour textures as sRGB. In 2D, blend gradients in a perceptual space (OKLab) |
| HDR rendering | Render with values above 1.0, then tone map | Bright skies, emissives, bloom | Fake it with bloom on brightness-thresholded sprites |
| Global illumination (GI) | Light bouncing between surfaces | Interiors, realism | A hemisphere light (sky colour above, ground colour below), baked lightmaps, painted bounce colour |
| Multi-bounce GI | Several bounces | High-end | N/A |
| Path tracing | Full physically based light transport | Offline or reference only | Use for reference renders to match against |
| Ray tracing (hardware ray queries) | GPU ray queries for shadows, reflections, GI | High-end desktop | N/A on WebGL |
| BVH / BLAS / TLAS | Acceleration structures for ray queries (bottom- and top-level) | Ray tracing, also fast picking and collision | `three-mesh-bvh` for raycasts and collision |
| Radiance / irradiance cache | Cached lighting samples reused over space and time | Dynamic GI | Light probes |
| DDGI (dynamic diffuse GI probes) | A grid of probes updated with rays for dynamic diffuse GI | Dynamic GI engines | N/A |
| Surfels | Surface elements that cache GI | Engine-level | N/A |
| Voxel GI | Scene voxelised for cone-traced GI | Engine-level | N/A |
| Screen-space GI (SSGI) | GI approximated from the depth and colour buffer | Mid-high 3D | Rim light plus ambient colour |
| ReSTIR (DI/GI) | Resampling for many-light sampling | Ray-traced engines | N/A |
| Importance sampling | Sample where the contribution is high | Path tracers, IBL prefiltering | N/A |
| Next-event estimation | Sample lights directly at each bounce | Path tracers | N/A |
| Russian roulette | Probabilistically terminate light paths without bias | Path tracers | N/A |
| Light probes / reflection probes | Captured lighting at points, applied to nearby objects | 3D with dynamic objects | One environment map for the whole scene |
| Image-based lighting (IBL) | Light the scene from an HDR environment map | Product-like 3D, outdoor | `scene.environment = pmremTexture` |
| Area lights | Lights with size, giving soft highlights | Interiors | `RectAreaLight`, or a soft gradient sprite |
| Photometric lights / IES profiles | Real-world light distribution patterns | Architectural realism | A cookie or gobo texture |
| Light clustering / tiled lighting | Bin lights per screen tile or cluster to support many lights | Many dynamic lights | Limit the light count. Fake small lights with additive sprites |
| Emissive surfaces | Self-lit materials (neon, lava, windows) | Night scenes, sci-fi | Emissive colour plus bloom. In a TUI, use bright or bold colours |
| Caustics | Focused light patterns from water or glass | Water scenes | Scrolling caustic texture projected on surfaces |
| Physically based sun and sky intensity | Correct sun versus sky ratio and exposure | Realistic outdoor | Pick a palette per time of day and weather instead |

## 2. Shadows and darkness

| Term | What | Care when | Stylised / cheap version |
|---|---|---|---|
| Shadow maps | Render depth from the light, then compare | Dynamic 3D shadows | Blob shadows (dark ellipse decals) under characters, which ground them instantly |
| Cascaded shadow maps | Several shadow maps by distance, for the sun | Large outdoor scenes | One shadow map fitted tightly to the play area |
| Virtual shadow maps | Very high-res paged shadow maps | Engine-level | N/A |
| Ray-traced shadows | Exact shadows by ray query | High-end | N/A |
| PCF / PCSS soft shadows | Filtered shadow edges, with penumbra growing with distance (PCSS) | 3D realism | `PCFSoftShadowMap`, or blurred blob shadows |
| Contact shadows | Small shadows where objects meet surfaces | Grounding objects | Darken the base of props or add a soft decal |
| Shadow bias / acne / peter-panning | Bias too low gives striped acne. Too high detaches shadows from casters (peter-panning) | Any shadow maps | Tune `shadow.bias` and `normalBias` per light |
| Ambient occlusion (SSAO/GTAO/RTAO) | Darkening in creases and corners | 3D depth and readability | Baked AO in textures or vertex colours, painted shading |
| Specular occlusion | Suppress reflections in occluded areas | PBR realism | N/A |
| Bent normals | Normals pointing toward the least-occluded direction, for better AO lighting | High-end | N/A |
| Capsule shadows | Characters approximated by capsules for soft shadows | Character grounding | Blob shadow |

## 3. Materials and surfaces

| Term | What | Stylised / cheap version |
|---|---|---|
| BRDF | A function describing how a surface reflects light | Toon ramp, matcap |
| GGX / microfacet model | The standard specular model in PBR | — |
| Multi-scatter / energy compensation | Keeps rough metals from looking too dark | — |
| Clear coat | A second glossy layer (car paint, lacquer) | `MeshPhysicalMaterial.clearcoat` |
| Sheen | Soft rim on fabric and velvet | Rim-light term |
| Anisotropy | Stretched highlights (brushed metal, hair) | Highlight texture |
| Subsurface scattering (SSS) | Light passing through skin, wax, snow or leaves | Wrap lighting, warm rim colour. For snow, a faint blue-cyan in shadows |
| Translucency / transmission | Light through thin or transparent materials | Back-lit tint |
| Thin-film interference | Iridescence (soap bubbles, oil) | Hue-shift by view angle |
| Fresnel | Surfaces reflect more at grazing angles | Rim highlight: `pow(1 - dot(N, V), k)`. Cheap and effective |
| Roughness / metalness workflow | The standard PBR parameter set | — |
| Normal mapping | Fake surface detail through per-pixel normals | Painted highlights |
| Parallax occlusion mapping (POM) | Fake depth by ray-marching a height map | Layered parallax cards |
| Displacement / tessellation | Real geometric detail from height maps | Pre-modelled detail |
| Detail maps | High-frequency texture tiled at close range | Noise overlay |
| Triplanar mapping | Project textures from 3 axes, with no UVs, for terrain and rocks | — |
| Texture bombing / anti-tiling | Break up visible tiling by random offsets and rotations | Scatter decals or props over tiles |
| Decals | Projected details (cracks, footprints, tracks in snow) | Sprite overlays |
| Weathering / wear masks | Dirt, rust and edge wear driven by masks | Painted grime |
| Wetness / puddles | Darker, glossier albedo when wet, plus puddle reflections | Darken and add specular in rain weather |
| Snow / dust accumulation | Material blends based on the up-facing normal | White on top faces, which is a cheap, big win for snowy scenes |
| Texel density | Consistent texture resolution across objects | Consistent brush or pixel size, so pixel art doesn't mix scales |
| Virtual texturing | Paged huge textures | N/A |
| Scanned / photogrammetry materials | Real-world captured materials | N/A for stylised games |
| Material layering / blending | Blend materials by masks or height | Vertex-colour blends |

## 4. Reflections

| Term | What | Stylised / cheap version |
|---|---|---|
| Screen-space reflections (SSR) | Reflections traced in the depth and colour buffer. They break at the screen edges | — |
| Ray-traced reflections | Exact reflections | N/A |
| Planar reflections | Render the scene mirrored for flat water or floors | Draw a flipped, faded, wobbly copy of the scene below the waterline |
| Reflection probes / box projection | Cubemaps, parallax-corrected for rooms | One env map |
| Glossy reflections | Blurred reflections for rough surfaces | Blurred env map mip |
| Hybrid reflections (screen-space + ray traced + probe fallback) | Use SSR where it has data, ray tracing where it doesn't, and a probe as the last resort | — |

## 5. Sky, air and water

| Term | What | Stylised / cheap version |
|---|---|---|
| Physically based sky / atmospheric scattering | Rayleigh and Mie scattering give the sky colour by sun angle | A gradient sky with 2–3 colour stops per time of day or weather |
| Aerial perspective | Distant objects fade toward the sky or haze colour and lose contrast | Fog, or a per-depth-layer tint. It is the single best depth cue for parallax 2.5D |
| Volumetric fog / froxels | 3D fog lit by lights (frustum voxels) | Layered fog cards, `scene.fog` |
| God rays / light shafts | Visible beams through gaps | Additive gradient quads |
| Volumetric clouds | Ray-marched 3D clouds | Painted cloud cards on parallax layers |
| Participating media | Any medium light scatters in (fog, smoke, water) | Tinted overlays |
| Height fog | Fog denser near the ground or in valleys | A vertical gradient overlay |
| Rain / rain streaks / splashes | Particle streaks plus ground splashes and wetness | Stretched particles aligned to velocity, plus splash sprites |
| FFT ocean | Spectral wave simulation | Summed sine or Gerstner waves |
| Foam / whitecaps | White foam on crests and around objects | Threshold on wave height |
| Shoreline wetness | A darker wet band near water | A gradient band |
| Underwater scattering / absorption | Colour shifts to blue-green with depth | A tint plus fog |
| Refraction | Bending through water or glass | Distortion by a scrolling normal texture |

**Weather tip:** Weather is a bundle of fog density, sky gradient, particle type, light colour, ambience bed and material wetness. Change all of them together, with eased transitions, so the weather reads as a single coherent change.

## 6. Camera and post-processing

| Term | What | Notes |
|---|---|---|
| Tone mapping (ACES / AgX) | Maps HDR values to display range | AgX handles saturated highlights more gracefully than ACES, which shifts hues in bright saturated colours (blues toward purple). Both desaturate, which alters a hand-picked palette, so stylised and unlit games often want no tone mapping or a neutral curve. Pick one deliberately |
| Exposure / eye adaptation | Auto-adjust brightness to the scene luminance | Smooth it slowly. A big win entering or leaving caves |
| Colour grading / LUT | Final colour look through a lookup table | Cheapest way to give a scene or weather a distinct mood. Works in 2D too (canvas filter, palette swap) |
| White balance | Neutralise or warm the light colour | Per time of day |
| Physical camera (aperture, shutter, ISO) | Exposure and DoF from camera parameters | Realism pipelines |
| Depth of field / bokeh | Blur outside the focus plane | Use sparingly. It can hurt readability. Good for menus and photo mode. A painterly 2.5D game can blur or simplify its far layers instead |
| Motion blur | Blur along motion | Provide an option to turn it off (motion comfort). Speed lines are the stylised version |
| Bloom / glare | Bright areas bleed light | Threshold carefully. Too much washes out the image |
| Lens flare | Artifacts from bright lights | Use subtly, or not at all |
| Chromatic aberration | Colour fringing at the edges | Subtle only. Good as a short hit or damage pulse effect |
| Vignetting | Darkened edges | Focuses attention on the centre |
| Film grain / sensor noise | Fine noise | Hides banding. Keep it subtle and animated |
| Lens distortion | Barrel or pincushion distortion | A CRT-style effect for retro games |
| Halation | Red-orange glow around highlights, like film | Film look |
| Image stability | No shimmering, crawling or popping between frames | Readability and comfort |
| TAA | Temporal anti-aliasing: jitter plus history blend | Smooth edges, but risks ghosting and blur |
| TAAU / temporal upscaling | TAA that also upscales | Performance |
| MSAA / FXAA / SMAA | Multisample, or post-process AA | `antialias: true` gives MSAA on the canvas in WebGL. It does not apply to offscreen render targets, so with a post-processing chain use a multisampled target or an FXAA or SMAA pass |
| Ghosting | Trails from stale temporal history | Fix with motion vectors and history clamping |
| Disocclusion | Newly revealed pixels have no history, so they look noisy or blurry | — |
| Motion vectors | Per-pixel screen motion | Needed for TAA and motion blur |
| Denoising (SVGF / à-trous) | Clean up noisy ray-traced results | — |
| Specular aliasing | Sparkling highlights on small or normal-mapped details | Roughness clamping by normal variance |
| Mip mapping | Prefiltered lower-res textures for distant surfaces | Always on for textures in a 3D scene. Off (nearest filtering) for crisp pixel art drawn at a fixed scale |
| Anisotropic filtering | Sharp textures at grazing angles | `texture.anisotropy = renderer.capabilities.getMaxAnisotropy()` |
| Temporal stability / flicker | Values that jitter frame to frame | Snap 2D to whole pixels. Avoid sub-pixel shimmer on thin lines |
| Blue noise / dithering | Well-distributed noise for dithering gradients and sampling | Fixes gradient banding in skies and fog. A strong stylised tool for retro or terminal looks too |

## 7. Geometry and detail

| Term | What | Stylised / cheap version |
|---|---|---|
| Virtualized geometry / meshlets | Nanite-style streaming of clustered geometry | N/A |
| Mesh shaders | A modern geometry pipeline | N/A on WebGL |
| Alpha to coverage | MSAA-smoothed alpha-tested edges (foliage, hair) | `alphaToCoverage: true` with MSAA |
| Alpha testing vs alpha blending | Cutout writes depth, so it needs no sorting and is cheap. Blending is translucent, needs back-to-front sorting and causes overdraw | Prefer cutout for foliage and cards |
| Order-independent transparency | Correct overlap of transparent layers without sorting | Sort by depth, avoid intersecting transparency |
| Hair and fur strands | Strand rendering | Shells or cards |
| Cloth simulation | Physically simulated fabric | A spring chain for scarves, capes and flags. Cheap and full of character |
| Skinning / blend shapes | Skeletal deformation, morph targets for faces | Sprite swaps |
| Silhouette detail | The outline shape carries recognisability | Design strong, readable silhouettes. Test in solid black |
| Bevelled edges / edge wear | Rounded edges catch highlights, so objects stop looking CG-sharp | Paint highlights on edges |

## 8. Nature

| Term | What | Stylised / cheap version |
|---|---|---|
| Foliage translucency | Leaves glow when backlit | Lighter tint on sun-facing or back-lit cards |
| Wind animation (trunk, branch, leaf) | Layered sway at different frequencies | Vertex shader sine on height, with per-instance phase offset. Gusts modulate the amplitude |
| Grass blades | Instanced blades with wind | Instanced cards |
| Procedural scattering | Place rocks, trees and grass by rules and noise | Seeded Poisson-disc sampling plus density masks |
| Biome / ecotope rules | Which plants grow where (altitude, slope, moisture) | Simple rule tables by zone |
| Tree growth models (space colonization, L-systems) | Generate believable branching | L-system silhouettes for 2D trees |
| Leaf litter | Ground debris that grounds the scene | Decal scatter |
| Terrain blending (objects into ground) | Objects blend into the ground instead of floating on it | Dark contact gradient, snow or dirt piled at the base |
| Erosion / hydrology | Simulated terrain shaping | Use for generating heightmaps offline |

## 9. Audit checklist for "looks flat or cheap"

1. **Value structure:** Does a greyscale screenshot read clearly, with distinct foreground, midground and background?
2. **Aerial perspective:** Do far layers fade toward the sky colour?
3. **Grounding:** Do objects have contact or blob shadows, or a darkened base?
4. **Light direction:** Is there one consistent key light, with rim or back light to separate silhouettes?
5. **Colour grading:** Is there a deliberate palette per scene or weather? Is the tone mapping chosen on purpose?
6. **Ambient motion:** Does anything move when the player stands still (wind, particles, critters)?
7. **Banding and aliasing:** Are gradients dithered and edges anti-aliased? Is there flicker?
8. **Readability:** Does the player stay the most legible thing on screen?

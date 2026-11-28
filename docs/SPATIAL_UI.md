# Bruno Simon-inspired spatial experience
Reference: https://bruno-simon.com/ — learn spatial discovery, physical feedback, curiosity and cohesive world-building, not a replica of his driving experience. Horizon OS should be a usable personal digital world. Default 2D mode stays fully functional.

## Modes
1. Interactive studio: stylized room with clickable and draggable objects, physical inbox bin and camera focus transitions.
2. Living knowledge universe: projects as hubs, notes as linked nodes, spring-like motion and optional audio cues.
3. Retro/modern OS desktop: draggable windows, depth, restrained CRT/glass effects and terminal widgets.
4. Scroll-driven diorama: camera travels through project stages (Inbox, In Progress, Review, Completed).
Future optional easter eggs, visitor Whisper Wall (requires moderation/privacy design), milestone doors and productivity-dependent environmental changes. Do not make rewards impede access to work.

| Object | Real action |
|---|---|
| Monitor | Tasks/Kanban |
| Bookshelf | Saved links/resources |
| Notebook | Notes |
| Wall calendar | Deadlines |
| Pinboard | Projects |
| Research lab | Papers |
| Arcade machine | Focus timer |
| Desk lamp | Theme |
| Postbox | Universal Inbox |
| Portal | Workspace switch |
| Floating islands | Academic, Development, Research, Personal |

## First studio prototype
Use low-poly procedural geometry or locally created Blender models. Establish a room, camera orbit/pan/zoom, lighting and five useful objects (monitor, notebook, bookshelf, pinboard, postbox). Connect clicks to the same application actions as 2D navigation; use labelled focusable DOM controls as equivalents. Add collision/drag feedback via Rapier only where useful, and smooth camera transitions via Drei or GSAP. Audio off by default, enable only after user gesture. Include Escape to exit scene focus, touch controls, reduced motion, visible focus and instant return to 2D. Handle WebGL failure and loading errors. No fabricated task completion or persistence.

## Engineering
Use a lazy-loaded route, shared app state and typed action registry. Separate scene assets, interaction controllers, camera, physics, audio and overlays. Use GLB/glTF exports with documented licenses and asset provenance, consistent scale and optimized geometry/textures. Dispose GPU resources, listeners and sound; pause offscreen rendering when possible. Use instancing, LOD, capped device pixel ratio and restrained postprocessing. Prefer WebGL compatibility; WebGPU optional after validation. Benchmark on actual hardware including low-power/mobile; report measured FPS/frame times and settings. Target 60fps on capable hardware, not a guarantee. User's RTX 3050 laptop is a reasonable development target, not proof of mobile performance.

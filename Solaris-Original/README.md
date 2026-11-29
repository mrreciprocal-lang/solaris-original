# Project Solaris — starter kit 0.1

**Stunning and snappy. One living material, many cultural identities.**

This is a research prototype and an engineering handoff, not a Windows theme installer. No system settings are changed. The browser lab uses native WebGL2, GLSL, vanilla JS modules, CSS and SVG icons; no package download or build step is required. Its renderer samples an actual local wallpaper texture, approximates a curved optical surface using an SDF/height field, and offsets texture coordinates with dispersion. A spring model controls local deformation. It is not a ray tracer or a fluid simulator.

## Run locally
1. Extract the ZIP to a development folder.
2. From that folder run `py -m http.server 8765 --bind 127.0.0.1` (Windows Python) or `python -m http.server 8765 --bind 127.0.0.1`.
3. Open `http://127.0.0.1:8765` in a WebGL2-capable browser. Don't double-click the HTML: the shader and module are fetched by the browser. Stop the server with Ctrl+C.
4. Hover/click a dock icon; drag the dock via a gap between buttons. Change thickness/refraction, toggle Merge lobe, and select the four atmospheric references. Reduced motion stops the spring animation. Buttons simulate activation; they do not launch Windows applications.
5. For unit tests, with Node 20+ installed: `node --test tests/*.mjs`.

If the status says Static fallback, WebGL initialization failed or context was lost. Check the browser console and GPU support; reload after resolving the problem. The app contains no external requests, accounts or telemetry.

## Read order for Codex
- `AGENTS.md`: instructions and definition of success.
- `docs/DESIGN.md`: design laws, cultural influences, motion and atmospheric continuum.
- `docs/ENGINEERING.md`: shader roadmap, dependency choices, Windows constraints and test plan.
- `docs/REFERENCES.md`: curated visual assets and what to extract from each.
- `docs/VALIDATION.md`: tests actually run and remaining blockers.
- `src/`: source. The mockup is a local wallpaper, live dock, and parameter panel. No native integration yet.

Living project document: https://docs.google.com/document/d/1MGO3VUCiCfGLcazQVfc-NY_yqo1q8Bs2uY9OAycvswo/edit?usp=drivesdk

References are for private project development; several generated desktop images contain illustrative personal notes. Do not publish or ship those unchanged. The four `assets/worlds` JPEGs are clean background images, not UI screenshots. The original renderings are design references rather than exact pixel targets.

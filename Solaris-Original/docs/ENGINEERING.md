# Engineering plan and decision record

## Phase A — browser material lab
Current: zero-dependency WebGL2 full-screen triangle and texture. A rounded-box SDF with local deformation and a smooth-union lobe produces a procedural boundary. Height is derived from inward distance; central differences estimate the normal. Offset sampling bends the real wallpaper, with a small RGB offset for dispersion, approximate Fresnel and curvature highlights. This is screen-space artistic optics, not physically exact ray tracing. The spring integrator uses small time steps and maps weight to frequency and rebound to damping. DOM controls stay sharp; no shader text distortion. Settings panel can tune material. Static fallback on unavailable/lost context. Browser draws only when dirty, but requestAnimationFrame bookkeeping continues while visible. Current drag shifts dock only horizontally. Merge lobe is a controlled SDF approximation, not a true volume-conserving multi-object solver.

Next: verify runtime; improve signed-distance shape with independently controlled asymmetric silhouette and physically inspired curvature; add volume conservation, constrained stable equilibrium, localized chromatic dispersion, absorption via Beer–Lambert, environment reflection and specular highlights. Evaluate separate pane geometry vs SDF layer. Consider shader antialias using fwidth and temporal aliasing at narrow necks. Evaluate bounding/scissor optimization and smaller offscreen target; sample scene once, reuse texture. Avoid expensive full-fluid sim unless simpler motion demonstrably fails. Add app-open/close mass reallocation and user-driven split. Provide screenshot comparison under a high-contrast test grid in addition to scenic wallpaper. Use keyboard and mouse interactions; do not mask latency with slow easing.

## Libraries / APIs — candidates, not installed
- WebGL2/GLSL: current baseline; no external dependencies. https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext
- PixiJS: optional when scene graph/assets complexity warrants; custom filters for a 2D implementation. https://pixijs.com/
- Three.js MeshPhysicalMaterial: separate experiment for thickness/transmission/iridescence in 3D; may increase cost and complexity. https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial
- Godot: optional standalone shader/physics lab, not a required production runtime. https://docs.godotengine.org/en/stable/tutorials/shaders/screen-reading_shaders.html
- Windows.UI.Composition / DirectComposition: public native compositor for owned visuals; prefer native composition where it fits. https://learn.microsoft.com/en-us/windows/win32/directcomp/directcomposition-portal
- CsWin32: generated Win32 interop. https://github.com/microsoft/CsWin32
- Vortice.Windows: C# DirectX bindings; choose minimal D3D11/DXGI modules after runtime compatibility review. https://github.com/amerkoleci/Vortice.Windows
- Win2D: optional Direct2D/custom effect route. https://github.com/microsoft/Win2D
- Lively Wallpaper: optional external animated wallpaper during prototyping; verify licensing before redistribution. https://github.com/rocksdanister/lively
- NAudio: optional audio effects later. https://github.com/naudio/NAudio
- PresentMon / WPR / WPA / GPUView: native telemetry. https://github.com/GameTechDev/PresentMon
- OpenGlass and SecureUxTheme: isolated opt-in research only; no DWM injection or patching in MVP. https://github.com/ALTaleX531/OpenGlass and https://github.com/namazso/SecureUxTheme

Verify exact versions, license and supported Windows build before choosing dependency pins. No claim these packages are installed or currently tested. See original living Google Doc for broader comparison.

## Phase B — native
Start standalone C# Windows executable; HWND host with native composition, ordinary accessible settings UI, rendering via D3D/HLSL where needed. Keep owned surfaces first, per-user config and normal Explorer untouched. Refraction against our own wallpaper is feasible; arbitrary external-window refraction or warp is not provided by ordinary public DWM APIs. Investigate documented backdrop/desktop capture options with explicit privacy/performance limits; never capture protected content or inject into DWM for baseline. Native Win10 end-of-support/ESU applicability and runtime compatibility must be checked on the specific machine. No security disabling. Separate Core, Host, Render, Dock, Launcher, Settings, Diagnostics modules; one process until necessary otherwise. Native app launch/activation, task events, keyboard, DPI/multi-monitor, safe exit next. Later optional wallpaper/audio and circadian engine. Installation/rollback only after validation.

## Performance and acceptance
Benchmark unmodified desktop first. Proposed targets, not measured: input visual response within a refresh interval where feasible, native refresh during animations (144 Hz is 6.94 ms if supported), additional idle CPU under 1%, private working set under 300 MB for core only. Measure p50/p95/p99 frame intervals, missed frames, input-to-visible latency, VRAM, GPU utilization, CPU and RAM, including while games/local AI run. rAF telemetry in this prototype is callback timing, not GPU present timing or end-to-end latency. Sample under 60/120/144 Hz, DPI scaling, fullscreen, context/device loss, reduce-motion, keyboard-only, rapid interrupt/reversal and multi-monitor. Wallpaper pauses when hidden/fullscreen/game/local AI policy requires it. Test and record before promising results.

Acceptance milestone: the dock refracts patterned background clearly, feels like heavy elastic liquid with controlled rebound, has legible controls that can be activated immediately, responds to pointer and keyboard, merges/separates cleanly, and settles without continuous work. Aesthetic review with user is mandatory before native port. No Windows modification yet.

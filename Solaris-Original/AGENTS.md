# Codex instructions — Solaris

## Mission
Build a gorgeous, fast, reversible Windows 10 desktop enhancement, not a replacement OS. The first milestone is a believable interactive optical liquid dock, not an installer or a suite of widgets. Read docs/DESIGN.md and docs/ENGINEERING.md, inspect assets/references/01-original-desktop.jpg and 04-material-spiral.jpg and 05-living-glass.jpg. These are more important than generic internet glassmorphism references. Don't settle for glowing rectangles or gradient amoebas.

## Start here
1. Inspect the actual Windows edition/build, GPU driver, monitor refresh/DPI, .NET/SDK tooling and current security servicing status. Report findings, do not modify settings. Initialize a local git repo if not already present.
2. Run the browser lab and Node tests. Fix shader compile/runtime bugs first; inspect the real rendered result. Add a reproducible browser smoke test for WebGL initialization, state controls, input, screenshots, and context loss. Capture baseline screenshot plus hover/press/merge sequence. No claim of GPU performance without native measurements.
3. Improve the dock optics and deformation until the reference's physical qualities are visible: real texture bending, thickness-dependent absorption, natural highlights, organic topology, stable content. Avoid total screen distortion. Keep icon hitboxes and keyboard focus deterministic. Review actual screenshots/recordings before adding functionality.
4. Replace full-screen shader work with a bounded dock surface/scissor or background prepass when useful. Profile before optimizing. Implement frame-independent, interruptible spring dynamics and settle to idle, with reduced-motion behavior.
5. After user approves the browser material, build a standalone native Windows prototype (C# + HWND and Windows.UI.Composition; Vortice/Direct3D where necessary). Port successful math to HLSL. No shell replacement, DWM injection, registry patch, administrator requirement, or installation changes during this milestone. Native app integration is a later gated task.

## Guardrails
- Preserve original references; add revisions as separate files.
- No extraneous branding, logos, generic emo skulls/lips, or stock retro props masquerading as design. Normal readable functional labels are welcome. Avoid a perpetual striped sun in every world.
- World and interface obey distinct visual laws. Strong visual character does not justify clutter. Keep dense optical effects near active edges, not text.
- Do not add heavy frameworks or dependencies without a measured rationale and a license review. Prefer small modular dependencies and public APIs.
- Keep commits small; report changes, measured results, known issues, next checkpoint. No claims that the RTX 3070 or Windows compositor was tested unless actually tested.

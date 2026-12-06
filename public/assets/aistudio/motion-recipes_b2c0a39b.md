# Motion recipes

## Kickboxing Energy — cinematic scroll narrative
1. Hero: athlete still/video with restrained scale-in and slow parallax; keep headline and CTA readable.
2. Scroll section transition: dark section remains pinned briefly while athlete cutout moves laterally; avoid long pin durations on mobile.
3. Punch impact: animate glove translate/scale with a short overshoot, add a radial flash and 2–3px shake for under 180ms, then settle.
4. Training cards: stagger only 60–100ms; use opacity + y movement rather than large rotations.
5. Final CTA: neon-yellow underline sweep and subtle glow, not constant pulsing.
6. Accessibility: disable parallax/shake when `prefers-reduced-motion: reduce` is enabled.

## Istatieh Decor — premium editorial motion
1. Curtain/wallpaper hero: slow image reveal with clip-path or opacity; 700–1100ms ease-out.
2. Gold line: scaleX from left to right once as the section enters.
3. Product gallery: stagger image reveals; no aggressive bounce.
4. Use warm lighting and soft depth, preserve burgundy/cream/gold palette.

## Performance guardrails
- Prefer transform and opacity; avoid animating layout dimensions on every frame.
- Lazy-load large images and 3D scenes; use poster images on mobile.
- Avoid scroll hijacking. Respect reduced motion and keep controls keyboard accessible.

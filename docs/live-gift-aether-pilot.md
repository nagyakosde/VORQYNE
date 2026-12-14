# VORQYNE LIVE AETHER pilot

## Current implementation boundary

Implementation branch: `feature/android-eas-updates`.

- Playback is implemented with `expo-image` (Expo SDK 54 dependency: `~3.0.11`).
- The preloader uses a separate invisible image instance with `autoplay={false}`; this loads the source/first frame but does not claim that every animation frame is decoded in advance.
- The visible player uses its own instance, keyed by the unique gift event ID, with autoplay enabled.
- `onDisplay` starts the visual animation and the queue's duration timer. It means the image was rendered, not that its animation completed.
- The queue timeout is keyed to the exact event ID. A stale timeout cannot finish a newer event.
- A longer fallback timeout releases the queue if image loading/display fails.
- The AETHER source remains the existing legacy GIF until a validated, transparent 720x720 animated WebP is committed. Do not label the current GIF as the new pilot.
- The existing 96x96 temporary WebP is only a local preview asset and is not included in this repository or suitable as the production AETHER render.

## AETHER master/export requirements

- Master project: Blender, Cinema 4D or After Effects project with editable camera, materials, lights, particles and render settings.
- Visual direction: glass-like spherical core, restrained polished metal orbit rings, internal violet/blue energy, premium sparse particles. Less intense and less busy than NEXUS.
- Export: animated WebP, 720x720, 30 FPS, 2.5-3 seconds, one play, true alpha on every frame.
- No baked black/white/checkerboard background. All glow, particles and rings must fade to fully transparent at the end.
- Keep the original editable master and render sequence; do not use a flattened MP4 as the alpha master.

## SVGA control

Create the SVGA control from the same rendered frame sequence and same alpha source as the WebP. Do not independently recreate the animation in SVGA, otherwise visual and performance comparisons are invalid. SVGA is a control experiment only, not the selected production format.

The current app does not yet include an SVGA native player. Any SVGA trial requires a native development build and a separately verified, maintained player package. It must not be added to the production app until the WebP Android trial is complete.

## Android test protocol

Run on a physical Android device with an active LiveKit remote video, not only a simulator or static preview.

Record for each format:
1. Encoded file size in bytes.
2. Width, height, frame count, frame durations and loop metadata.
3. Per-frame alpha validation, including corner pixels and alpha extrema.
4. Time from gift event to image load and first display.
5. JS-thread frame sampling from `GiftEffectMetrics` logs.
6. Native frame pacing / dropped frames using Android Studio Profiler or Perfetto; JS sampling is not a substitute for native decoder FPS.
7. App memory before preload, after preload, during playback, peak playback and after cleanup (`adb shell dumpsys meminfo com.vorqyne.app` or Android Studio Memory Profiler).
8. Confirm the image, glow, label and all decorative layers are removed after the expected duration.
9. Repeat the effect at least 10 times with the LiveKit video running and confirm that no previous timer closes a newer event.

## Acceptance

Do not mark the AETHER pilot successful until:
- a true-alpha WebP and same-source SVGA control exist;
- the WebP is visually close to the approved 3D reference;
- Android native playback is stable at the target 30 FPS over LiveKit;
- load/display latency, file size and memory are measured on-device;
- no stale frame, rectangle, checkerboard, glow or timer race remains.

The other five gift masters are blocked until the AETHER Android LIVE trial passes.

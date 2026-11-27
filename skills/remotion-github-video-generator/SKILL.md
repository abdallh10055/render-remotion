---
name: remotion-github-video-generator
description: Generates standardized 3-file Remotion video packages compatible with the GitHub Actions Remotion Render Studio (`src/videos/<slug>/`). Use whenever creating a new educational or automated YouTube video for this pipeline.
---

# Remotion GitHub Actions Video Package Skill

Use this skill whenever the user asks you to create a new video for the **GitHub Actions Remotion Render Studio**.
Every video MUST follow the **exact 3-code-file + 1-media-folder contract** below so that:
1. `scripts/validate_video_package.mjs` passes with zero errors,
2. `.github/workflows/render-video.yml` renders the MP4 cleanly at `1920x1080`, `30fps`, and
3. `src/App.tsx` previews the video live in `@remotion/player`.

---

## 1. Mandatory File Count & Folder Contract

For every new video with slug `<video-slug>` (lowercase kebab-case, e.g. `cyber-defense-lesson-3`), create **EXACTLY these 3 code files** inside `src/videos/<video-slug>/`:

1. `src/videos/<video-slug>/video.manifest.json`
2. `src/videos/<video-slug>/timeline.data.ts`
3. `src/videos/<video-slug>/VideoComposition.tsx`

And place all media assets (audio + images) inside:
- `public/videos/<video-slug>/` (e.g. `voiceover.mp3`, `slides/01.png`, `slides/02.png`, ...)

Then register the new package in **1 line** inside `src/videos/registry.ts` (so both `src/remotion/Root.tsx` and the Studio UI pick it up automatically).

> **NEVER** create extra ad-hoc composition roots, extra `Root.tsx` files, or scatter assets outside `public/videos/<video-slug>/`.

---

## 2. Exact File Specifications

### File 1: `src/videos/<video-slug>/video.manifest.json`
Must be valid JSON with these exact keys:
```json
{
  "id": "PascalCaseCompositionId",
  "slug": "video-slug",
  "title": "عنوان الفيديو بالعربية أو الإنجليزية",
  "description": "وصف مختصر للفيديو",
  "fps": 30,
  "width": 1920,
  "height": 1080,
  "durationInFrames": 9000,
  "audioPath": "videos/video-slug/voiceover.mp3",
  "category": "التصنيف أو المادة"
}
```
Rules:
- `id`: Alphanumeric + hyphens only (`^[A-Za-z0-9-]+$`), no spaces.
- `fps`: Always `30` unless explicitly requested otherwise (30fps keeps GitHub Actions renders fast).
- `durationInFrames`: `Math.round(totalDurationSeconds * fps)`.
- `audioPath`: Relative to `public/` (never prefix with `/public/`).

---

### File 2: `src/videos/<video-slug>/timeline.data.ts`
Must export `TIMELINE_DATA` and `secToFrame`:
```ts
export interface VideoSegment {
  id: string;
  index: number;
  sectionLabel: string;
  title: string;
  imagePath?: string;
  startSec: number;
  revealSec?: number;
  endSec: number;
  answerText?: string;
}

export const VIDEO_FPS = 30;
export const secToFrame = (sec: number): number => Math.round(sec * VIDEO_FPS);

export const TIMELINE_DATA = {
  intro: {
    startSec: 0,
    endSec: 10,
    title: 'عنوان المقدمة',
    subtitle: 'وصف فرعي',
  },
  segments: [
    // Sequentially ordered segments matching the voiceover timestamps
  ] as VideoSegment[],
  outro: {
    startSec: 290,
    endSec: 300,
    title: 'خاتمة الفيديو',
    subtitle: 'شكراً للمشاهدة',
  },
};
```

---

### File 3: `src/videos/<video-slug>/VideoComposition.tsx`
Must export both named `VideoComposition` and `default` `React.FC`.

#### Strict Remotion & Fast-Render Rules (CRITICAL for GitHub Actions CPU Rendering):
1. **Deterministic frame math only**: Use `useCurrentFrame()`, `useVideoConfig()`, `interpolate()`, and `spring()`. Never use CSS `@keyframes`, `requestAnimationFrame`, `setTimeout`, or Tailwind transition classes (`transition-*`, `animate-*`) inside Remotion scenes.
2. **Fast Rendering Performance**:
   - **NEVER** use `backdropFilter` / `backdrop-filter: blur(...)`.
   - **NEVER** animate `boxShadow` or SVG `<feGaussianBlur>`.
   - Animate ONLY GPU-friendly `opacity` and `transform: translate3d(...) scale(...)`.
   - Wrap each segment inside `<Sequence from={...} durationInFrames={...}>` so inactive segments unmount and consume zero CPU.
3. **Media Loading**:
   - Always load audio and images via `staticFile(manifest.audioPath)` and `staticFile(segment.imagePath)`.
   - Use Remotion's `<Audio>` and `<Img>` (never raw `<img>`).
4. **Authentic Source Material**:
   - If the source material is a PDF or worksheet, render the exact cropped PNG via `<Img />` without retyping or altering the original sheet typography; reveal answers non-destructively outside/below the image or with a translucent highlight overlay.

#### Minimal Template for `VideoComposition.tsx`:
```tsx
import React from 'react';
import { Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import manifest from './video.manifest.json';
import { TIMELINE_DATA, VideoSegment, secToFrame } from './timeline.data';

const SegmentCard: React.FC<{ segment: VideoSegment }> = ({ segment }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 180 } });
  const exit = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const revealOffset = segment.revealSec
    ? Math.max(0, secToFrame(segment.revealSec) - secToFrame(segment.startSec))
    : 0;
  const isRevealed = segment.revealSec !== undefined && frame >= revealOffset;

  return (
    <div
      dir="rtl"
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#05070e',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 64,
        gap: 24,
        opacity: Math.min(interpolate(enter, [0, 1], [0.9, 1]), exit),
        transform: `translate3d(0, ${interpolate(enter, [0, 1], [16, 0])}px, 0)`,
      }}
    >
      {segment.imagePath && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: 16, padding: 24, maxWidth: 1520, width: '100%' }}>
          <Img src={staticFile(segment.imagePath)} style={{ width: '100%', maxHeight: 540, objectFit: 'contain' }} />
        </div>
      )}
      {isRevealed && segment.answerText && (
        <div
          style={{
            maxWidth: 1520,
            width: '100%',
            padding: '18px 28px',
            borderRadius: 14,
            backgroundColor: 'rgba(6, 78, 59, 0.35)',
            border: '1.5px solid rgba(16, 185, 129, 0.55)',
            fontSize: 26,
            fontWeight: 700,
            color: '#ecfdf5',
          }}
        >
          {segment.answerText}
        </div>
      )}
    </div>
  );
};

export const VideoComposition: React.FC = () => {
  return (
    <div style={{ width: '100%', height: '100%', backgroundColor: '#05070e' }}>
      {manifest.audioPath && <Audio src={staticFile(manifest.audioPath)} />}
      {TIMELINE_DATA.segments.map((segment) => {
        const from = secToFrame(segment.startSec);
        const durationInFrames = Math.max(1, secToFrame(segment.endSec) - from);
        return (
          <Sequence key={segment.id} from={from} durationInFrames={durationInFrames}>
            <SegmentCard segment={segment} />
          </Sequence>
        );
      })}
    </div>
  );
};

export default VideoComposition;
```

---

## 3. Registration & Verification Checklist

1. Import `manifest` and `VideoComposition` in `src/videos/registry.ts` and append to `VIDEO_PACKAGES`.
2. Run `node scripts/validate_video_package.mjs <video-slug>` to verify the 3-file contract.
3. Push to GitHub or trigger `.github/workflows/render-video.yml` with `video_id=<manifest.id>` to render the final MP4 in GitHub Actions.

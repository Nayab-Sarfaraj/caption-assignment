# Polarcut Caption Script

Takes a video URL + a word-level transcript and outputs a captioned video with "text behind person" effect — big stylized hero word per caption beat, plain text underneath.

## How it works

1. **Download** video from URL
2. **Extract frames** via FFmpeg (JPEG, fast)
3. **Remove background** via rembg (u2net_human_seg, CoreML on Apple Silicon) → PNG cutouts per frame
4. **Render hero layer** via Remotion — video + big styled text (red Fredoka or gold Fraunces)
5. **Render plain layer** via Remotion — white/gold caption text on black background
6. **FFmpeg overlay** — paste person cutout on top of hero layer → hero text appears BEHIND person
7. **FFmpeg blend=lighten** — merge plain text (white on black) on top → white text appears IN FRONT

**Final stack (bottom → top):** video → hero text → person → plain text

## Project structure

```
render.ts              ← main orchestrator: download, rembg, bundle, render, ffmpeg
rembg_parallel.py      ← (unused) parallel rembg workers — kept for reference
src/
  index.ts             ← Remotion entry point
  Root.tsx             ← registers composition, dynamic duration from transcript
  CaptionVideo.tsx     ← caption overlay, both default + luxury styles
  captionLogic.ts      ← segment grouping + hero word selection
  types.ts             ← shared TypeScript types
```

## Prerequisites

### Node
```bash
npm install
```

### Python (rembg + CoreML acceleration)
```bash
# Install rembg
/opt/homebrew/Caskroom/miniconda/base/bin/pip install rembg[gpu] Pillow

# Install Apple Silicon CoreML backend (10-20x faster than CPU)
/opt/homebrew/Caskroom/miniconda/base/bin/pip install onnxruntime-silicon

# Verify CoreML is active
/opt/homebrew/Caskroom/miniconda/base/bin/python -c "import onnxruntime; print(onnxruntime.get_available_providers())"
# Should show: ['CoreMLExecutionProvider', ...]
```

### FFmpeg
```bash
brew install ffmpeg
```

## Transcript format

```json
[
  { "word": "Welcome", "start": 0.0, "end": 0.4 },
  { "word": "to",      "start": 0.4, "end": 0.5 }
]
```

`start`/`end` in seconds.

## Running

```bash
# Default style (red Fredoka hero + white Playfair plain)
npm run render -- <videoUrl> <transcriptPath.json> [outputPath]

# Luxury style (gold Fraunces hero + gold Fraunces plain)
npm run render -- <videoUrl> <transcriptPath.json> [outputPath] --style luxury
```

**Example:**
```bash
npm run render -- https://example.com/video.mp4 transcript.json out/final.mp4
npm run render -- https://example.com/video.mp4 transcript.json out/final.mp4 --style luxury
```

Output defaults to `out/final-video.mp4` if not specified.

## Speed notes

- rembg is the bottleneck — CoreML (Apple Neural Engine) makes it ~10x faster than CPU
- Cutout frames are cached in `public/cutout_frames/` — rerun skips rembg if frames exist
- To force re-run rembg: `rm -rf public/cutout_frames public/_raw_frames`

## Caption styles

| Style | Hero text | Plain text |
|-------|-----------|------------|
| `default` | Fredoka, 230px, bloody red `#C41010`, glow shadow | Playfair Display, 80px, white |
| `luxury` | Fraunces, 200px, buttery gold `#F2E8A0` | Fraunces, 88px, gold `#F2E8A0` |

Both styles use word-by-word typing effect for both hero and plain text.

## Preview / design tweaks

```bash
npm run studio
```

Live preview in browser — edit `CaptionVideo.tsx` and see changes instantly.

## Things to tune

- **Segment grouping** — `maxWordsPerSegment`, `maxGapSeconds` in `groupWordsIntoSegments` (`captionLogic.ts`)
- **Hero word selection** — currently: first word (or first two if first is a stopword). Can replace with LLM call for smarter emphasis.
- **Fonts/colors** — `CaptionVideo.tsx`, `HeroText` / `LuxuryHeroText` / `PlainText` / `LuxuryPlainText` components

import path from 'path';
import fs from 'fs';
import {execSync} from 'child_process';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {groupWordsIntoSegments} from './src/captionLogic';
import type {TranscriptWord, CaptionVideoProps, CaptionSegment} from './src/types';


function probeVideo(url: string): {width: number; height: number; duration: number; fps: number} {
  const raw = execSync(
    `ffprobe -v quiet -print_format json -show_streams ${JSON.stringify(url)}`,
    {encoding: 'utf-8'}
  );
  const streams = JSON.parse(raw).streams;
  const video = streams.find((s: {codec_type: string}) => s.codec_type === 'video');
  if (!video) throw new Error('No video stream found');
  // avg_frame_rate is a fraction string like "30/1" or "30000/1001"
  const [num, den] = (video.avg_frame_rate as string).split('/').map(Number);
  const fps = Math.round((num / den) * 100) / 100;
  return {
    width: video.width,
    height: video.height,
    duration: parseFloat(video.duration),
    fps,
  };
}

const REMBG_BIN = '/opt/homebrew/Caskroom/miniconda/base/bin/rembg';
const FFMPEG_BIN = '/opt/homebrew/bin/ffmpeg';

function runRembg(inputVideoPath: string, cutoutFramesDir: string): void {
  const rawFramesDir = path.join(path.dirname(inputVideoPath), '_raw_frames');

  fs.rmSync(rawFramesDir, {recursive: true, force: true});
  fs.mkdirSync(rawFramesDir, {recursive: true});
  fs.mkdirSync(cutoutFramesDir, {recursive: true});

  try {
    console.log('Extracting frames...');
    execSync(
      `${FFMPEG_BIN} -y -i ${JSON.stringify(inputVideoPath)} -q:v 2 ${JSON.stringify(path.join(rawFramesDir, 'frame_%06d.jpg'))}`,
      {stdio: 'inherit'}
    );

    console.log('Running rembg...');
    execSync(
      `${REMBG_BIN} p -m u2net_human_seg ${JSON.stringify(rawFramesDir)} ${JSON.stringify(cutoutFramesDir)}`,
      {stdio: 'inherit'}
    );
  } finally {
    fs.rmSync(rawFramesDir, {recursive: true, force: true});
  }
}

async function downloadVideo(url: string, outputPath: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download video (${res.status}): ${url}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(outputPath), {recursive: true});
  fs.writeFileSync(outputPath, buffer);
}

async function main() {
  const args = process.argv.slice(2);
  const styleFlag = args.includes('--style') ? args[args.indexOf('--style') + 1] : 'default';
  const positional = args.filter((a, i) => a !== '--style' && args[i - 1] !== '--style');
  const [videoUrl, transcriptPath, outputArg] = positional;

  if (!videoUrl || !transcriptPath) {
    console.error(
      'Usage: npx ts-node render.ts <videoUrl> <transcriptPath.json> [outputPath] [--style default|luxury]'
    );
    process.exit(1);
  }

  const captionStyle = (styleFlag === 'luxury' ? 'luxury' : 'default') as 'default' | 'luxury';

  const outputPath = outputArg || path.join(__dirname, 'out', 'final-video.mp4');

  // 1. Download video locally
  const publicDir = path.join(__dirname, 'public');
  const localVideoFile = 'input-video.mp4';
  const localVideoPath = path.join(publicDir, localVideoFile);
  console.log('Downloading video...');
  await downloadVideo(videoUrl, localVideoPath);

  // 2. Probe dimensions from local file (more reliable than probing remote URL)
  console.log('Probing video metadata...');
  const {width: videoWidth, height: videoHeight, duration: videoDuration, fps: videoFps} = probeVideo(localVideoPath);
  console.log(`  ${videoWidth}x${videoHeight}, ${videoDuration.toFixed(2)}s @ ${videoFps}fps`);

  // 3. Run rembg — outputs PNG frames with alpha into public/cutout_frames/
  const cutoutFramesDir = path.join(publicDir, 'cutout_frames');
  const existingFrames = fs.existsSync(cutoutFramesDir) ? fs.readdirSync(cutoutFramesDir).filter(f => f.endsWith('.png')) : [];
  if (existingFrames.length > 0) {
    console.log(`Reusing existing ${existingFrames.length} cutout frames (delete public/cutout_frames/ to re-run rembg).`);
  } else {
    runRembg(localVideoPath, cutoutFramesDir);
  }

  // 5. Load transcript and group into caption segments
  console.log('Loading transcript and grouping into caption segments...');
  const words: TranscriptWord[] = JSON.parse(fs.readFileSync(transcriptPath, 'utf-8'));
  const segments = groupWordsIntoSegments(words, {
    maxWordsPerSegment: 5,
    maxGapSeconds: 0.6,
  });

  const inputProps: CaptionVideoProps = {
    videoSrc: localVideoFile,
    cutoutFramesDir: 'cutout_frames',
    segments,
    videoWidth,
    videoHeight,
    videoDuration,
    videoFps,
    captionStyle,
  };

  // 4. Bundle with publicDir so the downloaded video is served
  console.log('Bundling Remotion project...');
  const bundleLocation = await bundle({
    entryPoint: path.join(__dirname, 'src', 'index.ts'),
    publicDir,
  });

  const tmpDir = path.join(__dirname, 'tmp');
  fs.mkdirSync(tmpDir, {recursive: true});
  fs.mkdirSync(path.dirname(outputPath), {recursive: true});

  const concurrency = Math.max(1, require('os').cpus().length - 1);
  const renderOpts = {serveUrl: bundleLocation, codec: 'h264' as const, pixelFormat: 'yuv420p' as const, crf: 18, concurrency};

  // 6. Render hero text layer
  console.log('Rendering hero text layer...');
  const heroLayerPath = path.join(tmpDir, 'hero-layer.mp4');
  const heroComposition = await selectComposition({serveUrl: bundleLocation, id: 'CaptionedVideo', inputProps: {...inputProps, captionMode: 'hero-only'}});
  await renderMedia({...renderOpts, composition: heroComposition, outputLocation: heroLayerPath, inputProps: {...inputProps, captionMode: 'hero-only'}});

  // 7. Render plain text layer
  console.log('Rendering plain text layer...');
  const plainLayerPath = path.join(tmpDir, 'plain-text.mp4');
  const plainComposition = await selectComposition({serveUrl: bundleLocation, id: 'CaptionedVideo', inputProps: {...inputProps, captionMode: 'plain-only'}});
  await renderMedia({...renderOpts, composition: plainComposition, outputLocation: plainLayerPath, inputProps: {...inputProps, captionMode: 'plain-only'}});

  // 8. FFmpeg overlays person cutout → hero text BEHIND person
  console.log('Overlaying person cutout...');
  const withPersonPath = path.join(tmpDir, 'with-person.mp4');
  execSync(
    `${FFMPEG_BIN} -y -i ${JSON.stringify(heroLayerPath)} -start_number 1 -framerate ${videoFps} -i ${JSON.stringify(path.join(cutoutFramesDir, 'frame_%06d.png'))} -filter_complex "[1:v]format=rgba[fg];[0:v][fg]overlay" -c:v libx264 -crf 18 -pix_fmt yuv420p ${JSON.stringify(withPersonPath)}`,
    {stdio: 'inherit'}
  );

  // 9. blend=lighten in RGB space: black→transparent, white→white, no YUV hue shift
  console.log('Overlaying plain text (lighten blend)...');
  execSync(
    `${FFMPEG_BIN} -y -i ${JSON.stringify(withPersonPath)} -i ${JSON.stringify(plainLayerPath)} -filter_complex "[0:v]format=gbrp[a];[1:v]format=gbrp[b];[a][b]blend=all_mode=lighten,format=yuv420p" -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart ${JSON.stringify(outputPath)}`,
    {stdio: 'inherit'}
  );

  fs.rmSync(heroLayerPath);
  fs.rmSync(plainLayerPath);
  fs.rmSync(withPersonPath);

  console.log(`\nDone! Video rendered to: ${outputPath}`);
}

main().catch((err) => {
  console.error('Render failed:', err);
  process.exit(1);
});

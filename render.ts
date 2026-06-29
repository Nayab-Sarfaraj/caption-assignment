import path from 'path';
import fs from 'fs';
import {execSync} from 'child_process';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {groupWordsIntoSegments} from './src/captionLogic';
import type {TranscriptWord, CaptionVideoProps} from './src/types';

function probeVideo(url: string): {width: number; height: number; duration: number; fps: number} {
  const raw = execSync(
    `ffprobe -v quiet -print_format json -show_streams -show_format ${JSON.stringify(url)}`,
    {encoding: 'utf-8'}
  );
  const parsed = JSON.parse(raw);
  const video = parsed.streams.find((s: {codec_type: string}) => s.codec_type === 'video');
  if (!video) throw new Error('No video stream found');
  const [num, den] = (video.avg_frame_rate as string).split('/').map(Number);
  const fps = Math.round((num / den) * 100) / 100;
  const duration = parseFloat(video.duration) || parseFloat(parsed.format?.duration) || 0;
  if (!duration) throw new Error('Could not determine video duration');
  return {
    width: video.width,
    height: video.height,
    duration,
    fps,
  };
}

const FFMPEG_BIN = '/opt/homebrew/bin/ffmpeg';
const PYTHON_BIN = '/opt/homebrew/Caskroom/miniconda/base/bin/python3';
const RVM_DIR = process.env.RVM_DIR || path.join(process.env.HOME || '', 'RobustVideoMatting');

function runRVM(inputVideoPath: string, cutoutVideoPath: string): void {
  const tmpDir = path.join(__dirname, 'tmp');
  const fgrPath = path.join(tmpDir, '_rvm_fgr.mp4');
  const alphaPath = path.join(tmpDir, '_rvm_alpha.mp4');

  try {
    console.log('Running Robust Video Matting...');
    execSync(
      `${PYTHON_BIN} ${JSON.stringify(path.join(__dirname, 'scripts', 'rvm_inference.py'))} \
--model-dir ${JSON.stringify(RVM_DIR)} \
--input ${JSON.stringify(inputVideoPath)} \
--fgr ${JSON.stringify(fgrPath)} \
--alpha ${JSON.stringify(alphaPath)}`,
      {stdio: 'inherit'}
    );

    console.log('Merging foreground + alpha into cutout video...');
    execSync(
      `${FFMPEG_BIN} -y \
-i ${JSON.stringify(fgrPath)} \
-i ${JSON.stringify(alphaPath)} \
-filter_complex "[0:v][1:v]alphamerge" \
-c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le \
${JSON.stringify(cutoutVideoPath)}`,
      {stdio: 'inherit'}
    );
  } finally {
    if (fs.existsSync(fgrPath)) fs.rmSync(fgrPath);
    if (fs.existsSync(alphaPath)) fs.rmSync(alphaPath);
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
      'Usage: npx ts-node render.ts <videoUrl> <transcriptPath.json> [outputPath] [--style default|luxury|karaoke]'
    );
    process.exit(1);
  }

  const captionStyle = (['luxury', 'karaoke', 'split', 'luxury-split', 'red-split'].includes(styleFlag) ? styleFlag : 'default') as 'default' | 'luxury' | 'karaoke' | 'split' | 'luxury-split' | 'red-split';
  const outputPath = outputArg || path.join(__dirname, 'out', 'final-video.mp4');

  // 1. Download video
  const publicDir = path.join(__dirname, 'public');
  const localVideoFile = 'input-video.mp4';
  const localVideoPath = path.join(publicDir, localVideoFile);
  console.log('Downloading video...');
  await downloadVideo(videoUrl, localVideoPath);

  // 2. Probe metadata
  console.log('Probing video metadata...');
  const {width: videoWidth, height: videoHeight, duration: videoDuration, fps: videoFps} = probeVideo(localVideoPath);
  console.log(`  ${videoWidth}x${videoHeight}, ${videoDuration.toFixed(2)}s @ ${videoFps}fps`);

  // 3. Load transcript
  console.log('Loading transcript...');
  const words: TranscriptWord[] = JSON.parse(fs.readFileSync(transcriptPath, 'utf-8'));
  const segments = groupWordsIntoSegments(words, {
    maxWordsPerSegment: 5,
    maxGapSeconds: 0.6,
  });

  const inputProps: CaptionVideoProps = {
    videoSrc: localVideoFile,
    segments,
    videoWidth,
    videoHeight,
    videoDuration,
    videoFps,
    captionStyle,
  };

  // 4. Bundle Remotion
  console.log('Bundling Remotion project...');
  const bundleLocation = await bundle({
    entryPoint: path.join(__dirname, 'src', 'index.ts'),
    publicDir,
  });

  const tmpDir = path.join(__dirname, 'tmp');
  fs.mkdirSync(tmpDir, {recursive: true});
  fs.mkdirSync(path.dirname(outputPath), {recursive: true});

  const concurrency = Math.max(1, require('os').cpus().length - 1);

  if (captionStyle === 'split' || captionStyle === 'luxury-split' || captionStyle === 'red-split') {
    // Split: Remotion renders video + captions together, no RVM, no compositing
    console.log('Rendering split video directly...');
    const composition = await selectComposition({serveUrl: bundleLocation, id: 'CaptionedVideo', inputProps});
    await renderMedia({
      serveUrl: bundleLocation,
      composition,
      outputLocation: outputPath,
      inputProps,
      codec: 'h264',
      imageFormat: 'jpeg',
      concurrency,
    });
  } else {
    // Default/luxury/karaoke: RVM cutout + layered compositing
    const cutoutVideoPath = path.join(publicDir, 'person_cutout.mov');
    const cutoutUrlCachePath = path.join(publicDir, '.cutout_url');
    const cachedUrl = fs.existsSync(cutoutUrlCachePath) ? fs.readFileSync(cutoutUrlCachePath, 'utf-8').trim() : '';
    const cutoutValid = fs.existsSync(cutoutVideoPath) && cachedUrl === videoUrl;
    if (cutoutValid) {
      console.log('Reusing existing person_cutout.mov (same video URL).');
    } else {
      runRVM(localVideoPath, cutoutVideoPath);
      fs.writeFileSync(cutoutUrlCachePath, videoUrl);
    }

    const captionRenderOpts = {
      serveUrl: bundleLocation,
      codec: 'prores' as const,
      pixelFormat: 'yuva444p10le' as const,
      imageFormat: 'png' as const,
      proResProfile: '4444' as const,
      concurrency,
    };

    console.log('Rendering hero captions...');
    const heroLayerPath = path.join(tmpDir, 'hero-captions.mov');
    const heroComposition = await selectComposition({serveUrl: bundleLocation, id: 'CaptionedVideo', inputProps: {...inputProps, captionMode: 'hero-only'}});
    await renderMedia({...captionRenderOpts, composition: heroComposition, outputLocation: heroLayerPath, inputProps: {...inputProps, captionMode: 'hero-only'}});

    console.log('Rendering plain captions...');
    const plainLayerPath = path.join(tmpDir, 'plain-captions.mov');
    const plainComposition = await selectComposition({serveUrl: bundleLocation, id: 'CaptionedVideo', inputProps: {...inputProps, captionMode: 'plain-only'}});
    await renderMedia({...captionRenderOpts, composition: plainComposition, outputLocation: plainLayerPath, inputProps: {...inputProps, captionMode: 'plain-only'}});

    console.log('Compositing final video...');
    execSync(
      `${FFMPEG_BIN} -y \
-i ${JSON.stringify(localVideoPath)} \
-i ${JSON.stringify(cutoutVideoPath)} \
-i ${JSON.stringify(heroLayerPath)} \
-i ${JSON.stringify(plainLayerPath)} \
-filter_complex "\
[2:v]format=rgba[hero];\
[0:v][hero]overlay=eof_action=pass[with_hero];\
[1:v]format=rgba[cutout];\
[with_hero][cutout]overlay[with_person];\
[3:v]format=rgba[plain];\
[with_person][plain]overlay=eof_action=pass[out]\
" \
-map "[out]" -map 0:a \
-c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart \
${JSON.stringify(outputPath)}`,
      {stdio: 'inherit'}
    );

    fs.rmSync(heroLayerPath);
    fs.rmSync(plainLayerPath);
  }

  console.log(`\nDone! → ${outputPath}`);
}

main().catch((err) => {
  console.error('Render failed:', err);
  process.exit(1);
});

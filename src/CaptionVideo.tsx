import React from 'react';
import {AbsoluteFill, OffthreadVideo, useCurrentFrame, useVideoConfig, interpolate, staticFile} from 'remotion';
import {loadFont as loadFredoka} from '@remotion/google-fonts/Fredoka';
import {loadFont as loadPlayfair} from '@remotion/google-fonts/PlayfairDisplay';
import {loadFont as loadFraunces} from '@remotion/google-fonts/Fraunces';
import type {CaptionVideoProps, CaptionSegment} from './types';

const {fontFamily: fredokaFamily} = loadFredoka();
const {fontFamily: playfairFamily} = loadPlayfair();
const {fontFamily: frauncesFamily} = loadFraunces();

const resolveSrc = (src: string) =>
  src.startsWith('http') ? src : staticFile(src);

const FRAMES_PER_WORD = 8; // frames between each word appearing

function typedWords(text: string, framesSinceStart: number): string {
  const words = text.split(' ');
  const n = Math.floor(framesSinceStart / FRAMES_PER_WORD) + 1;
  return words.slice(0, Math.min(n, words.length)).join(' ');
}

export const CaptionVideo: React.FC<CaptionVideoProps> = ({videoSrc, segments, captionMode = 'full', captionStyle = 'default'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTime = frame / fps;

  const activeSegmentIndex = segments.findIndex(
    (seg) => currentTime >= seg.start && currentTime < seg.end
  );
  const activeSegment = activeSegmentIndex >= 0 ? segments[activeSegmentIndex] : null;

  const Hero = captionStyle === 'luxury' ? LuxuryHeroText : HeroText;
  const Plain = captionStyle === 'luxury' ? LuxuryPlainText : PlainText;

  if (captionMode === 'plain-only') {
    return (
      <AbsoluteFill style={{backgroundColor: '#000000'}}>
        {activeSegment && <Plain segment={activeSegment} fps={fps} frame={frame} />}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <OffthreadVideo src={resolveSrc(videoSrc)} style={{width: '100%', height: '100%'}} />
      {activeSegment && <Hero segment={activeSegment} fps={fps} frame={frame} />}
      {captionMode === 'full' && activeSegment && <Plain segment={activeSegment} fps={fps} frame={frame} />}
    </AbsoluteFill>
  );
};

// ── Default style ────────────────────────────────────────────────────────────

const HeroText: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const fullWord = segment.words.slice(0, segment.heroWordCount).map(w => w.word.toLowerCase()).join(' ');
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;
  const opacity = interpolate(framesSinceStart, [0, 4], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const display = typedWords(fullWord, framesSinceStart);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 80}}>
      <svg width="0" height="0" style={{position: 'absolute'}}>
        <defs>
          <filter id="rough-text" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="5" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
      <div style={{
        fontSize: 230,
        fontWeight: 700,
        color: '#C41010',
        fontFamily: fredokaFamily,
        textShadow: ['0 0 8px rgba(255,40,40,0.9)', '0 0 22px rgba(200,0,0,0.7)', '0 0 45px rgba(140,0,0,0.45)'].join(', '),
        opacity,
        lineHeight: 1,
        textAlign: 'center',
        letterSpacing: -2,
        filter: 'url(#rough-text)',
      }}>
        {display}
      </div>
    </AbsoluteFill>
  );
};

const PlainText: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const fullText = segment.words.slice(segment.heroWordCount).map((w: {word: string}) => w.word).join(' ');
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;
  const display = typedWords(fullText, framesSinceStart);

  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 80}}>
      <div style={{
        fontSize: 80,
        fontWeight: 500,
        color: '#FFFFFF',
        fontFamily: playfairFamily,
        textShadow: '1px 2px 6px rgba(0,0,0,0.55)',
        textAlign: 'center',
        maxWidth: '85%',
        letterSpacing: 0.5,
        lineHeight: 1.3,
      }}>
        {display}
      </div>
    </AbsoluteFill>
  );
};

// ── Luxury style ────────────────────────────────────────────────────────────

const LUXURY_COLOR = '#F2E8A0';
const LUXURY_FONT: React.CSSProperties = {
  fontFamily: frauncesFamily,
  fontVariationSettings: "'opsz' 144, 'SOFT' 100",
  color: LUXURY_COLOR,
  letterSpacing: -3,
  lineHeight: 0.9,
};

const LuxuryHeroText: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const fullWord = segment.words.slice(0, segment.heroWordCount).map(w => w.word.toLowerCase()).join(' ');
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;
  const opacity = interpolate(framesSinceStart, [0, 4], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const hasI = fullWord.includes('i');

  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 60}}>
      <div style={{position: 'relative', opacity}}>
        {hasI && (
          <div style={{
            position: 'absolute',
            top: -28,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 22,
            height: 22,
            borderRadius: '50%',
            backgroundColor: LUXURY_COLOR,
            boxShadow: '0 2px 8px rgba(80,50,0,0.4)',
          }} />
        )}
        <div style={{...LUXURY_FONT, fontSize: 200, fontWeight: 900, textShadow: '3px 5px 16px rgba(80,50,0,0.45)'}}>
          {fullWord}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const LuxuryPlainText: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const fullText = segment.words.slice(segment.heroWordCount).map((w: {word: string}) => w.word.toLowerCase()).join(' ');
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;
  const display = typedWords(fullText, framesSinceStart);

  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 72}}>
      <div style={{...LUXURY_FONT, fontSize: 88, fontWeight: 900, textShadow: '1px 3px 10px rgba(70,40,0,0.45)', maxWidth: '85%', textAlign: 'center'}}>
        {display}
      </div>
    </AbsoluteFill>
  );
};

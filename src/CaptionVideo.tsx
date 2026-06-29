import React from 'react';
import {AbsoluteFill, OffthreadVideo, useCurrentFrame, useVideoConfig, interpolate, staticFile} from 'remotion';
import {loadFont as loadBebasNeue} from '@remotion/google-fonts/BebasNeue';
import {loadFont as loadMontserrat} from '@remotion/google-fonts/Montserrat';
import {loadFont as loadInstrumentSerif} from '@remotion/google-fonts/InstrumentSerif';
import {loadFont as loadRubikSprayPaint} from '@remotion/google-fonts/RubikSprayPaint';
import {loadFont as loadFraunces} from '@remotion/google-fonts/Fraunces';
import {loadFont as loadAnton} from '@remotion/google-fonts/Anton';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadGloock} from '@remotion/google-fonts/Gloock';
import type {CaptionVideoProps, CaptionSegment} from './types';

const {fontFamily: bebasFamily} = loadBebasNeue();
const {fontFamily: montserratFamily} = loadMontserrat();
const {fontFamily: instrumentSerifFamily} = loadInstrumentSerif();
const {fontFamily: rubikSprayPaintFamily} = loadRubikSprayPaint();
const {fontFamily: frauncesFamily} = loadFraunces();
const {fontFamily: antonFamily} = loadAnton();
const {fontFamily: interFamily} = loadInter();
const {fontFamily: gloockFamily} = loadGloock();

const resolveSrc = (src: string) =>
  src.startsWith('http') ? src : staticFile(src);

const FRAMES_PER_WORD = 8; // frames between each word appearing

function heroFontSize(text: string, max = 500): number {
  const strippedLen = text.replace(/[^a-zA-Z]/g, '').length || 1;
  if (strippedLen === 1) return 400;
  if (strippedLen === 2) return 280;
  if (strippedLen === 3) return 200;
  const chars = text.length || 1;
  return Math.min(max, Math.max(60, Math.floor(900 / chars)));
}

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

  if (captionStyle === 'karaoke') {
    return (
      <AbsoluteFill style={{backgroundColor: 'black'}}>
        <OffthreadVideo src={resolveSrc(videoSrc)} style={{width: '100%', height: '100%'}} />
        {activeSegment && <KaraokeText segment={activeSegment} fps={fps} frame={frame} />}
      </AbsoluteFill>
    );
  }

  if (captionStyle === 'split') {
    return (
      <AbsoluteFill style={{backgroundColor: 'black'}}>
        <OffthreadVideo src={resolveSrc(videoSrc)} style={{width: '100%', height: '100%'}} />
        {activeSegment && <SplitCaption segment={activeSegment} fps={fps} frame={frame} />}
      </AbsoluteFill>
    );
  }

  if (captionStyle === 'luxury-split') {
    return (
      <AbsoluteFill style={{backgroundColor: 'black'}}>
        <OffthreadVideo src={resolveSrc(videoSrc)} style={{width: '100%', height: '100%'}} />
        {activeSegment && <LuxurySplitCaption segment={activeSegment} fps={fps} frame={frame} />}
      </AbsoluteFill>
    );
  }

  if (captionStyle === 'red-split') {
    return (
      <AbsoluteFill style={{backgroundColor: 'black'}}>
        <OffthreadVideo src={resolveSrc(videoSrc)} style={{width: '100%', height: '100%'}} />
        {activeSegment && <RedSplitCaption segment={activeSegment} fps={fps} frame={frame} />}
      </AbsoluteFill>
    );
  }

  const Hero = captionStyle === 'luxury' ? LuxuryHeroText : HeroText;
  const Plain = captionStyle === 'luxury' ? LuxuryPlainText : PlainText;

  if (captionMode === 'plain-only') {
    return (
      <AbsoluteFill>
        {activeSegment && <Plain segment={activeSegment} fps={fps} frame={frame} />}
      </AbsoluteFill>
    );
  }

  if (captionMode === 'hero-only') {
    return (
      <AbsoluteFill>
        {activeSegment && <Hero segment={activeSegment} fps={fps} frame={frame} />}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <OffthreadVideo src={resolveSrc(videoSrc)} style={{width: '100%', height: '100%'}} />
      {activeSegment && <Hero segment={activeSegment} fps={fps} frame={frame} />}
      {activeSegment && <Plain segment={activeSegment} fps={fps} frame={frame} />}
    </AbsoluteFill>
  );
};

// ── Default style ────────────────────────────────────────────────────────────

const HeroText: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const fullWord = segment.words.slice(0, segment.heroWordCount).map(w => w.word.toUpperCase()).join(' ');
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;

  const opacity = interpolate(framesSinceStart, [0, 8], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});

  const fontSize = heroFontSize(fullWord, 320);
  const strippedLen = fullWord.replace(/[^a-zA-Z]/g, '').length;
  const isShort = strippedLen <= 3;

  const letterStyle = {
    fontSize,
    fontWeight: 400,
    color: '#E01212',
    fontFamily: rubikSprayPaintFamily,
    lineHeight: 1,
  };

  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 340}}>
      <div style={{opacity, width: '100%', padding: '0 48px', boxSizing: 'border-box'}}>
        {isShort ? (
          <div style={{display: 'flex', justifyContent: 'space-between', width: strippedLen === 3 ? '80%' : '100%', margin: '0 auto'}}>
            {Array.from(fullWord).map((char, i) => (
              <span key={i} style={letterStyle}>{char}</span>
            ))}
          </div>
        ) : (
          <div style={{...letterStyle, letterSpacing: Math.max(4, Math.round(fontSize / 12)), overflowWrap: 'break-word', wordBreak: 'break-word', textAlign: 'center'}}>
            {fullWord}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

const PlainText: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const words = segment.words.slice(segment.heroWordCount).map((w: {word: string}) => w.word);
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;
  const containerDelay = 6;

  if (!words.length) return null;

  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 240}}>
      <div style={{maxWidth: '72%', textAlign: 'center'}}>
        <div style={{
          fontSize: 78,
          fontWeight: 300,
          color: '#FFFFFF',
          fontFamily: instrumentSerifFamily,
          textAlign: 'center',
          letterSpacing: 0.5,
          lineHeight: 1.25,
          textShadow: '0 2px 12px rgba(0,0,0,0.9), 0 1px 4px rgba(0,0,0,1)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0 16px',
        }}>
          {words.map((word, i) => {
            const wordStart = containerDelay + i * FRAMES_PER_WORD;
            const opacity = interpolate(framesSinceStart, [wordStart, wordStart + 6], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
            const translateY = interpolate(framesSinceStart, [wordStart, wordStart + 6], [14, 0], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
            return (
              <span key={i} style={{display: 'inline-block', opacity, transform: `translateY(${translateY}px)`}}>
                {word}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Luxury style ────────────────────────────────────────────────────────────

const LUXURY_COLOR = '#EEE0A0';
const LUXURY_DARK = 'rgba(20,12,0,0.72)';

const LuxuryHeroText: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const fullWord = segment.words.slice(0, segment.heroWordCount).map(w => w.word.toUpperCase()).join(' ');
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;

  const opacity = interpolate(framesSinceStart, [0, 6], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const translateY = interpolate(framesSinceStart, [0, 10], [50, 0], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const fontSize = heroFontSize(fullWord, 320);
  const strippedLen = fullWord.replace(/[^a-zA-Z]/g, '').length;
  const isShort = strippedLen <= 3;

  const letterStyle = {
    fontFamily: gloockFamily,
    fontSize,
    fontWeight: 400,
    color: LUXURY_COLOR,
    lineHeight: 0.88,
    textShadow: ['2px 4px 0px rgba(60,35,0,1)', '0 0 40px rgba(220,180,80,0.35)'].join(', '),
  };

  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 340}}>
      <div style={{opacity, transform: `translateY(${translateY}px)`, width: '100%', padding: '0 48px', boxSizing: 'border-box'}}>
        {isShort ? (
          <div style={{display: 'flex', justifyContent: 'space-between', width: strippedLen === 3 ? '80%' : '100%', margin: '0 auto'}}>
            {Array.from(fullWord).map((char, i) => (
              <span key={i} style={letterStyle}>{char}</span>
            ))}
          </div>
        ) : (
          <div style={{...letterStyle, letterSpacing: Math.max(4, Math.round(fontSize / 12)), textAlign: 'center', overflowWrap: 'break-word', wordBreak: 'break-word'}}>
            {fullWord}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

const LuxuryPlainText: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const words = segment.words.slice(segment.heroWordCount).map((w: {word: string}) => w.word.toLowerCase());
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;
  const containerDelay = 10;

  if (!words.length) return null;

  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 230}}>
      <div style={{maxWidth: '88%', textAlign: 'center'}}>
        <div style={{
          fontFamily: gloockFamily,
          fontSize: 80,
          fontWeight: 400,
          color: LUXURY_COLOR,
          letterSpacing: 1,
          lineHeight: 1.2,
          textAlign: 'center',
          textShadow: '0 2px 14px rgba(0,0,0,0.95), 1px 2px 8px rgba(60,35,0,0.6)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0 18px',
        }}>
          {words.map((word, i) => {
            const wordStart = containerDelay + i * FRAMES_PER_WORD;
            const opacity = interpolate(framesSinceStart, [wordStart, wordStart + 7], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
            const translateY = interpolate(framesSinceStart, [wordStart, wordStart + 7], [16, 0], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
            return (
              <span key={i} style={{display: 'inline-block', opacity, transform: `translateY(${translateY}px)`}}>
                {word}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Karaoke style ────────────────────────────────────────────────────────────

const KaraokeText: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const currentTime = frame / fps;
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;
  const containerOpacity = interpolate(framesSinceStart, [0, 6], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});

  const heroWords = segment.words.slice(0, segment.heroWordCount);
  const bodyWords = segment.words.slice(segment.heroWordCount);

  const wordColor = (w: {start: number; end: number}) => {
    if (currentTime >= w.start && currentTime < w.end) return '#FFD600';
    if (currentTime >= w.end) return 'rgba(255,255,255,0.85)';
    return 'rgba(255,255,255,0.3)';
  };

  const wordScale = (w: {start: number; end: number}) =>
    currentTime >= w.start && currentTime < w.end ? 1.08 : 1;

  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 100, opacity: containerOpacity}}>
      <div style={{width: '88%', textAlign: 'center'}}>
        {heroWords.length > 0 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '0 12px',
            marginBottom: 16,
          }}>
            {heroWords.map((w, i) => (
              <span key={i} style={{
                fontFamily: antonFamily,
                fontSize: 120,
                fontWeight: 400,
                color: wordColor(w),
                textTransform: 'uppercase',
                lineHeight: 1,
                display: 'inline-block',
                transform: `scale(${wordScale(w)})`,
                textShadow: currentTime >= w.start && currentTime < w.end
                  ? '0 0 20px rgba(255,214,0,0.6), 0 2px 8px rgba(0,0,0,0.8)'
                  : '0 2px 8px rgba(0,0,0,0.8)',
                transition: 'color 0.05s',
              }}>
                {w.word}
              </span>
            ))}
          </div>
        )}
        {bodyWords.length > 0 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '0 10px',
          }}>
            {bodyWords.map((w, i) => (
              <span key={i} style={{
                fontFamily: interFamily,
                fontSize: 72,
                fontWeight: 800,
                color: wordColor(w),
                lineHeight: 1.25,
                display: 'inline-block',
                transform: `scale(${wordScale(w)})`,
                textShadow: currentTime >= w.start && currentTime < w.end
                  ? '0 0 16px rgba(255,214,0,0.5), 0 2px 6px rgba(0,0,0,0.8)'
                  : '0 2px 6px rgba(0,0,0,0.8)',
                transition: 'color 0.05s',
              }}>
                {w.word}
              </span>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ── Split style ──────────────────────────────────────────────────────────────

const SplitCaption: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const heroWords = segment.words.slice(0, segment.heroWordCount).map(w => w.word.toUpperCase()).join(' ');
  const bodyWords = segment.words.slice(segment.heroWordCount).map((w: {word: string}) => w.word);
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;

  // Hero: center of frame — chyron-style bar
  const heroOpacity = interpolate(framesSinceStart, [0, 10], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const heroScale = interpolate(framesSinceStart, [0, 10], [0.92, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const barScaleX = interpolate(framesSinceStart, [0, 12], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});

  return (
    <>
      {/* Center hero chyron */}
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
        <div style={{
          opacity: heroOpacity,
          transform: `scale(${heroScale})`,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0,
        }}>
          {/* top accent line */}
          <div style={{
            width: '60%',
            height: 3,
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.85), transparent)',
            transformOrigin: 'center',
            transform: `scaleX(${barScaleX})`,
            marginBottom: 14,
          }} />
          {/* hero word */}
          <div style={{
            fontFamily: antonFamily,
            fontSize: 210,
            fontWeight: 400,
            color: '#FFFFFF',
            letterSpacing: 8,
            lineHeight: 1,
            textAlign: 'center',
            textTransform: 'uppercase',
            textShadow: '0 0 60px rgba(255,255,255,0.18), 0 4px 24px rgba(0,0,0,0.9)',
            padding: '0 48px',
          }}>
            {heroWords}
          </div>
          {/* bottom accent line */}
          <div style={{
            width: '60%',
            height: 3,
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.85), transparent)',
            transformOrigin: 'center',
            transform: `scaleX(${barScaleX})`,
            marginTop: 14,
          }} />
        </div>
      </AbsoluteFill>

      {/* Bottom body words — word by word */}
      {bodyWords.length > 0 && (
        <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 80}}>
          <div style={{maxWidth: '80%', textAlign: 'center'}}>
            <div style={{
              fontSize: 130,
              fontWeight: 400,
              color: '#FFFFFF',
              fontFamily: montserratFamily,
              textAlign: 'center',
              letterSpacing: 0.5,
              lineHeight: 1.25,
              textShadow: '0 2px 12px rgba(0,0,0,0.95), 0 1px 4px rgba(0,0,0,1)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '0 16px',
            }}>
              {bodyWords.map((word, i) => {
                const wordStart = 8 + i * FRAMES_PER_WORD;
                const opacity = interpolate(framesSinceStart, [wordStart, wordStart + 6], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
                const translateY = interpolate(framesSinceStart, [wordStart, wordStart + 6], [14, 0], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
                return (
                  <span key={i} style={{display: 'inline-block', opacity, transform: `translateY(${translateY}px)`}}>
                    {word}
                  </span>
                );
              })}
            </div>
          </div>
        </AbsoluteFill>
      )}
    </>
  );
};

const LuxurySplitCaption: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const heroWords = segment.words.slice(0, segment.heroWordCount).map(w => w.word.toUpperCase()).join(' ');
  const bodyWords = segment.words.slice(segment.heroWordCount).map((w: {word: string}) => w.word.toLowerCase());
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;

  const heroOpacity = interpolate(framesSinceStart, [0, 12], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const heroTranslateY = interpolate(framesSinceStart, [0, 12], [30, 0], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const barScaleX = interpolate(framesSinceStart, [0, 14], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});

  return (
    <>
      {/* Center luxury hero */}
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
        <div style={{
          opacity: heroOpacity,
          transform: `translateY(${heroTranslateY}px)`,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}>
          <div style={{
            width: '55%',
            height: 2,
            background: `linear-gradient(90deg, transparent, ${LUXURY_COLOR}, transparent)`,
            transformOrigin: 'center',
            transform: `scaleX(${barScaleX})`,
            marginBottom: 16,
            boxShadow: `0 0 12px rgba(220,180,80,0.5)`,
          }} />
          <div style={{
            fontFamily: gloockFamily,
            fontSize: 210,
            fontWeight: 400,
            color: LUXURY_COLOR,
            letterSpacing: 10,
            lineHeight: 1,
            textAlign: 'center',
            textShadow: ['2px 4px 0px rgba(60,35,0,1)', '0 0 60px rgba(220,180,80,0.3)', '0 4px 32px rgba(0,0,0,0.95)'].join(', '),
            padding: '0 48px',
          }}>
            {heroWords}
          </div>
          <div style={{
            width: '55%',
            height: 2,
            background: `linear-gradient(90deg, transparent, ${LUXURY_COLOR}, transparent)`,
            transformOrigin: 'center',
            transform: `scaleX(${barScaleX})`,
            marginTop: 16,
            boxShadow: `0 0 12px rgba(220,180,80,0.5)`,
          }} />
        </div>
      </AbsoluteFill>

      {/* Bottom body — word by word, italic gold */}
      {bodyWords.length > 0 && (
        <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 80}}>
          <div style={{maxWidth: '80%', textAlign: 'center'}}>
            <div style={{
              fontFamily: gloockFamily,
              fontSize: 130,
              fontWeight: 400,
              fontStyle: 'italic',
              color: LUXURY_COLOR,
              letterSpacing: 1,
              lineHeight: 1.25,
              textAlign: 'center',
              textShadow: '0 2px 14px rgba(0,0,0,0.95), 1px 2px 8px rgba(60,35,0,0.6)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '0 18px',
            }}>
              {bodyWords.map((word, i) => {
                const wordStart = 8 + i * FRAMES_PER_WORD;
                const opacity = interpolate(framesSinceStart, [wordStart, wordStart + 7], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
                const translateY = interpolate(framesSinceStart, [wordStart, wordStart + 7], [14, 0], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
                return (
                  <span key={i} style={{display: 'inline-block', opacity, transform: `translateY(${translateY}px)`}}>
                    {word}
                  </span>
                );
              })}
            </div>
          </div>
        </AbsoluteFill>
      )}
    </>
  );
};

const RedSplitCaption: React.FC<{segment: CaptionSegment; fps: number; frame: number}> = ({segment, fps, frame}) => {
  const heroWords = segment.words.slice(0, segment.heroWordCount).map(w => w.word.toUpperCase()).join(' ');
  const bodyWords = segment.words.slice(segment.heroWordCount).map((w: {word: string}) => w.word);
  const segmentStartFrame = Math.round(segment.start * fps);
  const framesSinceStart = frame - segmentStartFrame;

  const heroOpacity = interpolate(framesSinceStart, [0, 10], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const heroScale = interpolate(framesSinceStart, [0, 10], [0.92, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
  const barScaleX = interpolate(framesSinceStart, [0, 12], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});

  return (
    <>
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
        <div style={{
          opacity: heroOpacity,
          transform: `scale(${heroScale})`,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}>
          <div style={{
            width: '55%',
            height: 3,
            background: 'linear-gradient(90deg, transparent, #E01212, transparent)',
            transformOrigin: 'center',
            transform: `scaleX(${barScaleX})`,
            marginBottom: 14,
            boxShadow: '0 0 16px rgba(224,18,18,0.7)',
          }} />
          <div style={{
            fontFamily: rubikSprayPaintFamily,
            fontSize: 210,
            fontWeight: 400,
            color: '#E01212',
            letterSpacing: 8,
            lineHeight: 1,
            textAlign: 'center',
            textShadow: '0 0 40px rgba(224,18,18,0.4), 0 4px 32px rgba(0,0,0,0.95)',
            padding: '0 48px',
          }}>
            {heroWords}
          </div>
          <div style={{
            width: '55%',
            height: 3,
            background: 'linear-gradient(90deg, transparent, #E01212, transparent)',
            transformOrigin: 'center',
            transform: `scaleX(${barScaleX})`,
            marginTop: 14,
            boxShadow: '0 0 16px rgba(224,18,18,0.7)',
          }} />
        </div>
      </AbsoluteFill>

      {bodyWords.length > 0 && (
        <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 80}}>
          <div style={{maxWidth: '80%', textAlign: 'center'}}>
            <div style={{
              fontFamily: instrumentSerifFamily,
              fontSize: 130,
              fontWeight: 300,
              color: '#FFFFFF',
              letterSpacing: 0.5,
              lineHeight: 1.25,
              textAlign: 'center',
              textShadow: '0 2px 12px rgba(0,0,0,0.95), 0 1px 4px rgba(0,0,0,1)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '0 16px',
            }}>
              {bodyWords.map((word, i) => {
                const wordStart = 8 + i * FRAMES_PER_WORD;
                const opacity = interpolate(framesSinceStart, [wordStart, wordStart + 6], [0, 1], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
                const translateY = interpolate(framesSinceStart, [wordStart, wordStart + 6], [14, 0], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'});
                return (
                  <span key={i} style={{display: 'inline-block', opacity, transform: `translateY(${translateY}px)`}}>
                    {word}
                  </span>
                );
              })}
            </div>
          </div>
        </AbsoluteFill>
      )}
    </>
  );
};

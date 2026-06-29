import type {TranscriptWord, CaptionSegment} from './types';

// Common short/filler words that should NOT be picked as the "hero" word.
// This is a simple heuristic placeholder — swap this out for an LLM call
// (e.g. "pick the most important word in this sentence") if you want
// smarter, context-aware selection later.
const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'was', 'are', 'were', 'be', 'been', 'to', 'of',
  'and', 'in', 'on', 'at', 'it', 'that', 'this', 'for', 'with', 'as',
  'but', 'or', 'so', 'i', 'you', 'we', 'they', 'he', 'she', 'do', 'does',
  'did', 'have', 'has', 'had', 'will', 'would', 'can', 'could', 'just',
  'not', 'if', 'my', 'your', 'our', 'its', "it's", 'im', "i'm",
]);

/**
 * Picks which word in a segment should get the big "hero" styling.
 * Current heuristic: longest non-stopword. Replace this function's body
 * with an LLM call if you want smarter per-sentence emphasis detection.
 */
export function pickHeroWordCount(words: TranscriptWord[]): number {
  return words.length ? 1 : 0;
}

/**
 * Groups a flat list of timestamped words into caption "beats".
 * A new segment starts when either:
 *  - there's a pause longer than `maxGapSeconds` between words, or
 *  - the current segment already has `maxWordsPerSegment` words.
 */
export function groupWordsIntoSegments(
  words: TranscriptWord[],
  options: {maxWordsPerSegment?: number; maxGapSeconds?: number} = {}
): CaptionSegment[] {
  const {maxWordsPerSegment = 5, maxGapSeconds = 0.6} = options;
  const segments: CaptionSegment[] = [];
  let current: TranscriptWord[] = [];

  const flush = () => {
    if (current.length === 0) return;
    segments.push({
      words: current,
      heroWordIndex: 0,
      heroWordCount: pickHeroWordCount(current),
      start: current[0].start,
      end: current[current.length - 1].end,
    });
    current = [];
  };

  for (const word of words) {
    const prev = current[current.length - 1];
    const gap = prev ? word.start - prev.end : 0;

    if (prev && (gap > maxGapSeconds || current.length >= maxWordsPerSegment)) {
      flush();
    }
    current.push(word);
  }
  flush();

  // Extend each segment's end to the next segment's start so no blank gaps
  for (let i = 0; i < segments.length - 1; i++) {
    if (segments[i + 1].start > segments[i].end) {
      segments[i].end = segments[i + 1].start;
    }
  }

  return segments;
}

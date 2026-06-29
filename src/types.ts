// A single word from the transcript, with timing in seconds
export interface TranscriptWord {
  word: string;
  start: number; // seconds
  end: number; // seconds
}

// A group of consecutive words shown together as one caption "beat"
export interface CaptionSegment {
  words: TranscriptWord[];
  heroWordIndex: number; // always 0 — hero starts at first word
  heroWordCount: number; // 1 or 2 — how many leading words get hero treatment
  start: number; // seconds, = words[0].start
  end: number; // seconds, = words[last].end
}

export interface CaptionVideoProps {
  videoSrc: string;
  segments: CaptionSegment[];
  videoWidth?: number;
  videoHeight?: number;
  videoDuration?: number;
  videoFps?: number;
  captionMode?: 'hero-only' | 'plain-only' | 'full';
  captionStyle?: 'default' | 'luxury' | 'karaoke' | 'split' | 'luxury-split' | 'red-split';
  [key: string]: unknown;
}

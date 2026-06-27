import React from 'react';
import {Composition} from 'remotion';
import {CaptionVideo} from './CaptionVideo';
import type {CaptionVideoProps} from './types';

const DEFAULT_FPS = 30;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="CaptionedVideo"
      component={CaptionVideo}
      fps={DEFAULT_FPS}
      width={1080}
      height={1920}
      calculateMetadata={({props}: {props: CaptionVideoProps}) => {
        const segments = props.segments ?? [];
        const lastSegment = segments[segments.length - 1];
        const fallbackDuration = lastSegment ? lastSegment.end + 1 : 5;
        const fps = props.videoFps ?? DEFAULT_FPS;

        return {
          fps,
          width: props.videoWidth ?? 1080,
          height: props.videoHeight ?? 1920,
          durationInFrames: Math.max(
            1,
            Math.ceil((props.videoDuration ?? fallbackDuration) * fps)
          ),
        };
      }}
      defaultProps={{
        videoSrc: '',
        segments: [],
      } as CaptionVideoProps}
    />
  );
};

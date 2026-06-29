import sys
import os
import argparse

import torch

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--model-dir', required=True, help='Path to RobustVideoMatting repo')
    parser.add_argument('--input', required=True, help='Input video path')
    parser.add_argument('--fgr', required=True, help='Output foreground video path')
    parser.add_argument('--alpha', required=True, help='Output alpha video path')
    parser.add_argument('--downsample-ratio', type=float, default=0.4)
    args = parser.parse_args()

    if not os.path.isdir(args.model_dir):
        print(f'ERROR: RVM directory not found: {args.model_dir}', file=sys.stderr)
        print('Clone it: git clone https://github.com/PeterL1n/RobustVideoMatting', file=sys.stderr)
        sys.exit(1)

    checkpoint = os.path.join(args.model_dir, 'rvm_mobilenetv3.pth')
    if not os.path.isfile(checkpoint):
        print(f'ERROR: Checkpoint not found: {checkpoint}', file=sys.stderr)
        print('Download from: https://github.com/PeterL1n/RobustVideoMatting/releases', file=sys.stderr)
        sys.exit(1)

    sys.path.insert(0, args.model_dir)
    from model import MattingNetwork
    from inference import convert_video

    if torch.backends.mps.is_available():
        device = torch.device('mps')
    elif torch.cuda.is_available():
        device = torch.device('cuda')
    else:
        device = torch.device('cpu')

    print(f'Device: {device}')

    model = MattingNetwork('mobilenetv3').eval().to(device)
    model.load_state_dict(torch.load(checkpoint, map_location=device))

    convert_video(
        model,
        input_source=args.input,
        output_type='video',
        output_alpha=args.alpha,
        output_foreground=args.fgr,
        output_video_mbps=8,
        downsample_ratio=args.downsample_ratio,
        seq_chunk=4,
        progress=True,
    )

if __name__ == '__main__':
    main()

#!/usr/bin/env python3
import sys, os
from multiprocessing import Pool, cpu_count
from rembg import remove, new_session
from PIL import Image

def init_worker(model_name):
    global _session
    _session = new_session(model_name)

def process_frame(args):
    inp, out = args
    if os.path.exists(out):
        return
    img = Image.open(inp)
    result = remove(img, session=_session)
    result.save(out)

if __name__ == '__main__':
    in_dir, out_dir, model_name = sys.argv[1], sys.argv[2], sys.argv[3]
    os.makedirs(out_dir, exist_ok=True)
    frames = sorted(f for f in os.listdir(in_dir) if f.endswith('.png'))
    args = [(os.path.join(in_dir, f), os.path.join(out_dir, f)) for f in frames]
    workers = max(1, cpu_count() - 1)
    print(f"Processing {len(frames)} frames with {workers} parallel workers...", flush=True)
    with Pool(workers, initializer=init_worker, initargs=(model_name,)) as p:
        for i, _ in enumerate(p.imap_unordered(process_frame, args), 1):
            print(f"\r  {i}/{len(frames)}", end='', flush=True)
    print()

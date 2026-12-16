#!/usr/bin/env python3
"""Reels on Wheels: makes a black and white "person matte" video from a talking head clip.
White is the person, black is the background. Usage: person_matte.py in.mp4 model.tflite out.mp4"""
import subprocess
import sys

import cv2
import numpy as np

try:
    from ai_edge_litert.interpreter import Interpreter
except Exception:  # older name
    from tflite_runtime.interpreter import Interpreter  # type: ignore

src, model, out = sys.argv[1], sys.argv[2], sys.argv[3]
cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
ok, frame = cap.read()
if not ok:
    sys.exit("cannot read video")
h, w = frame.shape[:2]
scale = 640.0 / max(h, w)
ow, oh = max(2, int(w * scale) // 2 * 2), max(2, int(h * scale) // 2 * 2)

it = Interpreter(model_path=model, num_threads=2)
it.allocate_tensors()
inp = it.get_input_details()[0]
outp = it.get_output_details()[0]
S = inp["shape"][1]

enc = subprocess.Popen(
    ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{ow}x{oh}", "-r", f"{fps:.3f}",
     "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", out],
    stdin=subprocess.PIPE,
)

prev = None
while ok:
    small = cv2.resize(frame, (S, S), interpolation=cv2.INTER_AREA)
    x = cv2.cvtColor(small, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
    it.set_tensor(inp["index"], x[None])
    it.invoke()
    m = it.get_tensor(outp["index"])[0]
    m = m[..., 0] if m.ndim == 3 else m
    m = cv2.resize(m, (ow, oh), interpolation=cv2.INTER_CUBIC)
    # steady between frames so the edge does not flicker
    prev = m if prev is None else 0.55 * m + 0.45 * prev
    t = np.clip((prev - 0.38) / 0.34, 0, 1)
    t = t * t * (3 - 2 * t)
    t = cv2.GaussianBlur(t, (0, 0), 1.2)
    enc.stdin.write((t * 255).astype(np.uint8).tobytes())
    ok, frame = cap.read()
enc.stdin.close()
sys.exit(enc.wait())

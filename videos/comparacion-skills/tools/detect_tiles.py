# Finds frames where Chrome captured the page as a repeated tile grid (WebGL/compositor glitch under concurrency 2).
# A tiled frame matches itself shifted by its tile period both horizontally and vertically (any period 15-70% of the side).
import sys, subprocess, numpy as np
src = sys.argv[1]; W, H = 192, 108
args = ['-framerate', '30', '-start_number', '0', '-i', src] if '%' in src else ['-i', src]
p = subprocess.run(['ffmpeg', '-v', 'error', *args, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True)
fr = np.frombuffer(p.stdout, np.uint8).reshape(-1, H, W).astype(np.float32)
def best(f, axis):
    n = f.shape[axis]; out = []
    for s in range(int(n * 0.15), int(n * 0.7)):
        a = f[:, :n - s] if axis == 1 else f[:n - s]; b = f[:, s:] if axis == 1 else f[s:]
        out.append(np.abs(a - b).mean())
    return min(out)
bad = []
for i, f in enumerate(fr):
    if f.std() < 6: continue                       # flat/dark frames (fades, credits) cannot be judged
    base = np.abs(f - f.mean()).mean()
    if best(f, 1) / base < 0.22 and best(f, 0) / base < 0.22: bad.append(i)
print(len(fr), 'frames; tiled:', bad, file=sys.stderr)
print(','.join(map(str, bad)))

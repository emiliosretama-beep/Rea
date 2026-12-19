# Independent glitch check: a single bad frame differs strongly from BOTH neighbours while the neighbours match each other.
import sys, subprocess, numpy as np
W, H = 192, 108
src = sys.argv[1]
args = ['-framerate', '30', '-start_number', '0', '-i', src] if '%' in src else ['-i', src]
p = subprocess.run(['ffmpeg', '-v', 'error', *args, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True)
fr = np.frombuffer(p.stdout, np.uint8).reshape(-1, H, W).astype(np.float32)
d = lambda a, b: np.abs(fr[a] - fr[b]).mean()
bad = []
for i in range(1, len(fr) - 1):
    m = min(d(i - 1, i), d(i, i + 1)); n = d(i - 1, i + 1)
    if m > 6 and m > 2.5 * n: bad.append((i, round(m, 1), round(n, 1)))
print(src.split('/')[-1], len(fr), 'frames; spikes:', bad, file=sys.stderr)
print(','.join(str(b[0]) for b in bad))

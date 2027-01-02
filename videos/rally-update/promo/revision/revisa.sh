V=$1; O=$2; PYV=/home/user/artemnovitckii/claude-animation-skills/kit/.venv/bin/python
(python3 ~/.claude/skills/ffmpeg-skill/scripts/check.py $V --platform tiktok 2>&1 | grep -E "FAIL|resol|duration|loudness|peak|checks" | cut -c1-90) & (ffmpeg -v error -y -i $V -vf "fps=2.5,scale=190:-1,tile=11x5" -frames:v 1 $O) & ($PYV $(dirname "$0")/oye.py $V) & ($PYV - $V <<'PY'
import cv2,numpy as np,sys
c=cv2.VideoCapture(sys.argv[1]); p=None;n=0;q=[];k=[]
while True:
    o,f=c.read()
    if not o: break
    g=cv2.resize(f,(108,192)).astype(int)
    if g.mean()<8:k.append(n)
    if p is not None and np.abs(g-p).mean()<.1:q.append(n)
    p=g;n+=1
print(n,'cuadros; negros',k,'; congelados',q)
PY
) & wait

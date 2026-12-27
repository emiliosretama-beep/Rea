#!/usr/bin/env python3
"""Pitido de censura, hecho por código. pitido.py -> $VIDEOS_TMP/sfx/Pitido_codigo.wav"""
import os,numpy as np,soundfile as sf
SR=48000; t=np.arange(int(.22*SR))/SR; y=np.sin(2*np.pi*1000*t)*np.minimum(1,np.minimum(t/.006,(t[-1]-t)/.01)); sf.write(os.environ['VIDEOS_TMP']+'/sfx/Pitido_codigo.wav',np.stack([y,y],1)*.7,SR); print('ok')

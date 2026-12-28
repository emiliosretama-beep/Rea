#!/usr/bin/env python3
"""Pantalla partida: arriba una toma y abajo otra (misma cámara y mismo cuadro).  python3 junta_dos.py <carpeta> <arriba> <abajo> <salida> <y0_arriba> <y0_abajo>   (y0 = desde qué renglón se recorta cada una, 960 de alto)"""
import sys,subprocess; D,A,B,O,ya,yb=sys.argv[1:]
subprocess.run(['ffmpeg','-v','error','-y','-i',f'{D}/{A}.mp4','-i',f'{D}/{B}.mp4','-filter_complex',f'[0:v]crop=1080:960:0:{ya}[a];[1:v]crop=1080:960:0:{yb}[b];[a][b]vstack=shortest=1[v]','-map','[v]','-c:v','libx264','-preset','veryfast','-crf','12','-pix_fmt','yuv420p',f'{D}/{O}.mp4'],check=True); print(O,'lista')

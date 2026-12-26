// Archivos de audio de prueba hechos con ffmpeg (se guardan en /tmp y se reutilizan).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

export const MEDIA_DIR = join(tmpdir(), 'mis-clases-media');

export function hasFfmpeg() {
  try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; }
}

const RECIPES = {
  'nota-corta.m4a': ['-f', 'lavfi', '-i', 'sine=f=220:d=200', '-ac', '1', '-c:a', 'aac', '-b:a', '64k', '-metadata', 'creation_time=2026-12-04T15:15:00Z'],
  'clase-25min.m4a': ['-f', 'lavfi', '-i', 'sine=f=250:d=1500', '-ac', '1', '-c:a', 'aac', '-b:a', '64k'],
  'clase-90min.m4a': ['-f', 'lavfi', '-i', 'sine=f=200:d=5400', '-ac', '1', '-c:a', 'aac', '-b:a', '64k'],
  'sin-perdida.m4a': ['-f', 'lavfi', '-i', 'anoisesrc=d=200:c=pink:a=0.3', '-ac', '1', '-ar', '44100', '-c:a', 'alac'],
  'video.mp4': ['-f', 'lavfi', '-i', 'testsrc=d=30:s=320x240:r=15', '-f', 'lavfi', '-i', 'sine=f=440:d=30', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-shortest'],
  'fragmentado.m4a': ['-f', 'lavfi', '-i', 'sine=f=300:d=20', '-ac', '1', '-c:a', 'aac', '-movflags', 'frag_keyframe+empty_moov'],
  'grande.wav': ['-f', 'lavfi', '-i', 'sine=f=300:d=240', '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le'],
  'audio.aac': ['-f', 'lavfi', '-i', 'sine=f=300:d=5', '-ac', '1', '-c:a', 'aac'],
};

export function media(name) {
  mkdirSync(MEDIA_DIR, { recursive: true });
  const file = join(MEDIA_DIR, name);
  if (!existsSync(file)) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...RECIPES[name], file]);
  return file;
}

/** Duración (s) y errores de decodificación según ffmpeg: lo más parecido a lo que hará Groq. */
export function ffcheck(file) {
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
  const codec = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', file]).toString().trim();
  const streams = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', file]).toString().trim().split('\n');
  const errors = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'null', '-']).stderr.toString().trim();
  return { duration, codec, streams, errors };
}

import { Config } from '@remotion/cli/config';

// Entorno sin GPU: Chrome del sistema + ANGLE (software).
Config.setBrowserExecutable('/usr/bin/google-chrome');
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);

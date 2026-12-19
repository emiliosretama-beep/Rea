import {Config} from '@remotion/cli/config';
// remotion-render skill prefers its bundled browser, but remotion.media is unreachable from this container -> system Chrome
Config.setBrowserExecutable('/usr/bin/google-chrome');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(90);
Config.setChromiumOpenGlRenderer('angle');
